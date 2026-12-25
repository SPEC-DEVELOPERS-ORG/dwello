import type { UserProfile } from '../../shared/auth/profile.js';
import { AppError } from '../../shared/errors/AppError.js';
import { toPage, type Page } from '../../shared/http/pagination.js';
import { findActiveCityById } from '../cities/cities.repository.js';
import * as photosRepo from '../photos/photos.repository.js';
import { removeFiles } from '../photos/photos.storage.js';
import * as repo from './properties.repository.js';
import type {
  CreatePropertyBody,
  MyPropertiesQuery,
  Property,
  PropertyStatus,
  SearchPropertiesQuery,
  UpdatePropertyBody,
} from './properties.schemas.js';

/**
 * Editing any of these on an approved (active) listing sends it back to admin review,
 * so a listing can't be approved and then quietly changed (anti-scam rule).
 * Adding or deleting photos has the same effect (see the photos module).
 */
export const REVIEW_SENSITIVE_FIELDS = [
  'monthlyRent',
  'depositAmount',
  'cityId',
  'subCity',
  'area',
  'latitude',
  'longitude',
  'propertyType',
] as const;

type StoredProperty = Property & { ownerId: string };

const strip = ({ ownerId: _ownerId, ...property }: StoredProperty): Property => property;

const notFound = () => AppError.notFound('Property not found');

const assertCityExists = async (cityId: number) => {
  if (!(await findActiveCityById(cityId))) {
    throw AppError.validation([{ location: 'body', path: 'cityId', message: 'Unknown city' }]);
  }
};

/** Loads a listing owned by the user. Other users' listings look like 404 (no existence leak). */
export const loadOwned = async (user: UserProfile, id: string): Promise<StoredProperty> => {
  const property = await repo.findById(id);
  if (!property || property.ownerId !== user.id) throw notFound();
  return property;
};

/** Loads an approved (public) listing; anything else is 404. */
export const loadActive = async (id: string): Promise<StoredProperty> => {
  const property = await repo.findById(id);
  if (property?.status !== 'active') throw notFound();
  return property;
};

/** Loads a listing that is or was public. Listings that were never approved are 404. */
export const loadPublished = async (id: string): Promise<StoredProperty> => {
  const property = await repo.findById(id);
  if (!property?.publishedAt) throw notFound();
  return property;
};

const currentValue = (property: Property, field: (typeof REVIEW_SENSITIVE_FIELDS)[number]) =>
  field === 'cityId' ? property.city.id : property[field];

// ---------------------------------------------------------------------------
// Owner actions
// ---------------------------------------------------------------------------

export const create = async (user: UserProfile, body: CreatePropertyBody): Promise<Property> => {
  await assertCityExists(body.cityId);
  return repo.insert(user.id, {
    ...body,
    subCity: body.subCity ?? null,
    area: body.area ?? null,
    latitude: body.latitude ?? null,
    longitude: body.longitude ?? null,
    depositAmount: body.depositAmount ?? null,
    areaSqm: body.areaSqm ?? null,
    availableFrom: body.availableFrom ?? null,
  });
};

export const update = async (
  user: UserProfile,
  id: string,
  body: UpdatePropertyBody,
): Promise<{ property: Property; sentBackToReview: boolean }> => {
  const existing = await loadOwned(user, id);
  if (body.cityId !== undefined && body.cityId !== existing.city.id) await assertCityExists(body.cityId);

  const sentBackToReview =
    existing.status === 'active' &&
    REVIEW_SENSITIVE_FIELDS.some(
      (field) => body[field] !== undefined && body[field] !== currentValue(existing, field),
    );

  const property = await repo.update(id, {
    ...body,
    ...(sentBackToReview && { status: 'pending_review' as const }),
  });
  return { property, sentBackToReview };
};

const SUBMITTABLE: PropertyStatus[] = ['draft', 'rejected', 'archived', 'rented'];

/** Sends a listing to admin review. Rejected/archived/rented listings can be resubmitted. */
export const submit = async (user: UserProfile, id: string): Promise<Property> => {
  const existing = await loadOwned(user, id);
  if (existing.status === 'pending_review') throw AppError.conflict('This listing is already waiting for review');
  if (!SUBMITTABLE.includes(existing.status)) throw AppError.conflict('This listing is already approved');
  return repo.update(id, { status: 'pending_review', rejectionReason: null });
};

/** Hides a listing (owner no longer wants it shown). */
export const archive = async (user: UserProfile, id: string): Promise<Property> => {
  const existing = await loadOwned(user, id);
  if (existing.status === 'archived') throw AppError.conflict('This listing is already archived');
  return repo.update(id, { status: 'archived' });
};

/** Marks an approved listing as rented (hidden from search). */
export const markRented = async (user: UserProfile, id: string): Promise<Property> => {
  const existing = await loadOwned(user, id);
  if (existing.status !== 'active') throw AppError.conflict('Only approved (active) listings can be marked as rented');
  return repo.update(id, { status: 'rented' });
};

/** Drafts can be deleted; anything that was ever submitted is archived instead (kept for moderation). */
export const remove = async (user: UserProfile, id: string): Promise<void> => {
  const existing = await loadOwned(user, id);
  if (existing.status !== 'draft') {
    throw AppError.conflict('Only drafts can be deleted. Archive the listing instead.');
  }
  const photos = await photosRepo.list(id);
  await repo.remove(id); // also deletes the photo rows
  await removeFiles(photos.map((photo) => photo.storage_path));
};

export const listMine = async (user: UserProfile, query: MyPropertiesQuery): Promise<Page<Property>> => {
  const { rows, total } = await repo.listByOwner(user.id, query.status, query);
  return toPage(rows, total, query);
};

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------

export const search = async (query: SearchPropertiesQuery): Promise<Page<Property>> => {
  const { page, pageSize, sort, ...filters } = query;
  const { rows, total } = await repo.searchActive(filters, sort, { page, pageSize });
  return toPage(rows, total, { page, pageSize });
};

/** Public listings side by side, in the requested order. */
export const compare = async (ids: string[]): Promise<{ data: Property[]; unavailableIds: string[] }> => {
  const byId = new Map((await repo.findActiveByIds(ids)).map((property) => [property.id, property]));
  return {
    data: ids.flatMap((id) => byId.get(id) ?? []),
    unavailableIds: ids.filter((id) => !byId.has(id)),
  };
};

/**
 * Active listings are public. Other statuses are visible only to the owner and admins;
 * everyone else gets 404.
 */
export const getById = async (id: string, viewer: UserProfile | undefined): Promise<Property> => {
  const property = await repo.findById(id);
  if (!property) throw notFound();
  const canSeeUnpublished = viewer && (viewer.id === property.ownerId || viewer.role === 'admin');
  if (property.status !== 'active' && !canSeeUnpublished) throw notFound();
  return strip(property);
};
