import type { User } from '@supabase/supabase-js';
import { getSupabase } from '../../config/supabase.js';
import { approveProperty, rejectProperty, setVerification } from '../../modules/admin/admin.service.js';
import { listActiveCities } from '../../modules/cities/cities.repository.js';
import * as favorites from '../../modules/favorites/favorites.service.js';
import * as inquiries from '../../modules/inquiries/inquiries.service.js';
import * as photos from '../../modules/photos/photos.service.js';
import { removeFiles } from '../../modules/photos/photos.storage.js';
import * as properties from '../../modules/properties/properties.service.js';
import * as reports from '../../modules/reports/reports.service.js';
import { findProfileById, type UserProfile } from '../../shared/auth/profile.js';
import { DEMO_LISTINGS, DEMO_USERS, INQUIRY_MESSAGE, REJECTION_REASON, REPORT_DETAILS, type DemoListing, type DemoUserKey } from './data.js';
import { drawPictures } from './pictures.js';

const PAGE_SIZE = 1000;
const PARALLEL_LISTINGS = 4;

/**
 * Demo accounts carry `demo: true` in app_metadata, which users can't set themselves. Only those
 * are ever deleted, so a real account can't be removed by mistake.
 */
export const findDemoUsers = async (): Promise<User[]> => {
  const found: User[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await getSupabase().auth.admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) throw error;
    found.push(...data.users.filter((user) => user.app_metadata.demo === true));
    if (data.users.length < PAGE_SIZE) return found;
  }
};

const loadProfile = async (id: string, email: string | null): Promise<UserProfile> => {
  const record = await findProfileById(id, email);
  if (!record) throw new Error(`No profile for user ${id}. Are all migrations applied?`);
  return record.profile;
};

/** Listings can only be approved by an admin. We use an existing one instead of creating an admin with a shared password. */
const findAdmin = async (): Promise<UserProfile> => {
  const { data, error } = await getSupabase()
    .from('profiles').select('id').eq('role', 'admin').is('deleted_at', null).order('created_at').limit(1).maybeSingle<{ id: string }>();
  if (error) throw error;
  if (!data) throw new Error('Create an admin first (README, "Admin"): listings need an admin to approve them.');
  return loadProfile(data.id, null);
};

const createUser = async (key: DemoUserKey, password: string): Promise<UserProfile> => {
  const { email, fullName, phone, role } = DEMO_USERS[key];
  const { data, error } = await getSupabase().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, phone, role },
    app_metadata: { demo: true },
  });
  if (error) throw new Error(`Could not create ${email}: ${error.message}`, { cause: error });
  return loadProfile(data.user.id, email);
};

const createListing = async (owner: UserProfile, admin: UserProfile, cityId: number, index: number, listing: DemoListing) => {
  const { owner: _owner, city: _city, status, ...body } = listing;
  const { id } = await properties.create(owner, { ...body, cityId });
  for (const picture of await drawPictures(index)) await photos.add(owner, id, picture);
  if (status === 'draft') return id;

  const { updatedAt } = await properties.submit(owner, id);
  if (status === 'active') await approveProperty(admin, id, updatedAt);
  if (status === 'rejected') await rejectProperty(admin, id, REJECTION_REASON);
  return id;
};

export const seedDemo = async (password: string): Promise<{ users: number; listings: number }> => {
  if ((await findDemoUsers()).length > 0) throw new Error('Demo data already exists. Run "npm run demo:remove" first.');
  const [admin, cities] = await Promise.all([findAdmin(), listActiveCities()]);
  const cityIds = new Map(cities.map((city) => [city.name, city.id]));
  const missing = DEMO_LISTINGS.find((listing) => !cityIds.has(listing.city));
  if (missing) throw new Error(`City "${missing.city}" is not in the database.`);

  try {
    const [abebe, sara, hana] = [await createUser('abebe', password), await createUser('sara', password), await createUser('hana', password)];
    const owners = { abebe, sara };
    for (const key of ['abebe', 'sara'] as const) {
      if (DEMO_USERS[key].verified) await setVerification(admin, owners[key].id, true);
    }

    const ids: string[] = [];
    for (let start = 0; start < DEMO_LISTINGS.length; start += PARALLEL_LISTINGS) {
      const batch = DEMO_LISTINGS.slice(start, start + PARALLEL_LISTINGS);
      // allSettled: when one fails, the others must be finished before the cleanup below.
      const results = await Promise.allSettled(
        batch.map((listing, i) => createListing(owners[listing.owner], admin, cityIds.get(listing.city)!, start + i, listing)),
      );
      for (const result of results) {
        if (result.status === 'rejected') throw result.reason;
        ids.push(result.value);
      }
    }

    const active = ids.filter((_, index) => DEMO_LISTINGS[index]!.status === 'active');
    await favorites.add(hana, active[0]!);
    await favorites.add(hana, active[1]!);
    await inquiries.create(hana, active[0]!, INQUIRY_MESSAGE);
    await reports.create(hana, active[4]!, { reason: 'fake_photos', details: REPORT_DETAILS });
    return { users: 3, listings: ids.length };
  } catch (error) {
    await removeDemo(); // no half-finished demo
    throw error;
  }
};

const check = ({ error }: { error: { message: string } | null }) => {
  if (error) throw new Error(error.message, { cause: error });
};

/** Deletes the demo accounts with everything they own, including what testers added to it. */
export const removeDemo = async (): Promise<{ users: number; listings: number }> => {
  const db = getSupabase();
  const userIds = (await findDemoUsers()).map((user) => user.id);
  if (userIds.length === 0) return { users: 0, listings: 0 };

  const { data, error } = await db
    .from('properties').select('id, property_images(storage_path)').in('owner_id', userIds)
    .returns<{ id: string; property_images: { storage_path: string }[] }[]>();
  if (error) throw error;
  const listingIds = data.map((property) => property.id);

  // Reports first: the database keeps a listing as evidence while a report refers to it.
  if (listingIds.length > 0) {
    check(await db.from('reports').delete().in('property_id', listingIds));
    check(await db.from('properties').delete().in('id', listingIds));
    await removeFiles(data.flatMap((property) => property.property_images.map((image) => image.storage_path)));
  }
  check(await db.from('reports').delete().in('reporter_id', userIds));
  check(await db.from('profiles').delete().in('id', userIds));
  for (const id of userIds) check(await db.auth.admin.deleteUser(id));
  return { users: userIds.length, listings: listingIds.length };
};
