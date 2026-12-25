import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminRepo, banned, removals, resetAdmin, reviews } from './helpers/fakeAdminRepo.js';
import { resetProperties, seedProperty, store } from './helpers/fakePropertiesRepo.js';
import { resetFakeSupabase, seedUser, tokenFor } from './helpers/fakeSupabase.js';

vi.mock('../src/config/supabase.js', async () => {
  const fake = await import('./helpers/fakeSupabase.js');
  return {
    isSupabaseConfigured: () => true,
    getSupabase: () => fake.adminClient,
    getSupabaseAuthClient: () => fake.authClient,
  };
});
vi.mock('../src/modules/admin/admin.repository.js', async () => (await import('./helpers/fakeAdminRepo.js')).adminRepo);
vi.mock('../src/modules/properties/properties.repository.js', async () => (await import('./helpers/fakePropertiesRepo.js')).propertiesRepo);
vi.mock('../src/modules/photos/photos.repository.js', async () => (await import('./helpers/fakePropertiesRepo.js')).photosRepo);
vi.mock('../src/modules/cities/cities.repository.js', async () => (await import('./helpers/fakePropertiesRepo.js')).citiesRepo);

const { createApp } = await import('../src/app.js');
const schemas = await import('../src/modules/admin/admin.schemas.js');
const app = createApp({ apiDocs: true });

let admin: ReturnType<typeof seedUser>;
let owner: ReturnType<typeof seedUser>;
let renter: ReturnType<typeof seedUser>;
let adminToken: string;

const UNKNOWN_ID = '99999999-0000-4000-8000-000000000000';
const as = (token: string) => ({ Authorization: `Bearer ${token}` });
const get = (path: string, token = adminToken) => request(app).get(`/api/v1/admin${path}`).set(as(token));
const post = (path: string, body: object, token = adminToken) =>
  request(app).post(`/api/v1/admin${path}`).set(as(token)).send(body);
const put = (path: string, body: object, token = adminToken) =>
  request(app).put(`/api/v1/admin${path}`).set(as(token)).send(body);
const pending = () => seedProperty(owner.id, { status: 'pending_review' });

beforeEach(() => {
  vi.restoreAllMocks();
  resetFakeSupabase();
  resetProperties();
  resetAdmin();
  admin = seedUser('admin@example.com', 'secret-pass-1', { role: 'admin', full_name: 'Meron Admin' });
  owner = seedUser('owner@example.com', 'secret-pass-1', { role: 'owner', full_name: 'Abebe Owner', phone: '+251911000000' });
  renter = seedUser('renter@example.com', 'secret-pass-1', { full_name: 'Sara Renter' });
  adminToken = tokenFor(admin);
});

it('every admin endpoint refuses anonymous users, renters and owners', async () => {
  const { id } = pending();
  const spec = (await request(app).get('/api/docs/openapi.json')).body;
  const endpoints = Object.entries(spec.paths as Record<string, object>)
    .filter(([path]) => path.startsWith('/admin/'))
    .flatMap(([path, methods]) => Object.keys(methods).map((method) => [method, path.replace('{id}', id)] as const));
  expect(endpoints).toHaveLength(12);

  for (const [method, path] of endpoints) {
    const call = () => request(app)[method as 'get' | 'post' | 'put' | 'patch'](`/api/v1${path}`);
    expect((await call()).status).toBe(401);
    for (const user of [owner, renter]) expect((await call().set(as(tokenFor(user)))).status).toBe(403);
  }
  expect(store.get(id)!.status).toBe('pending_review');
});

it('GET /overview returns the dashboard counts', async () => {
  pending();
  seedProperty(owner.id, { status: 'active' });
  const res = await get('/overview');
  expect(schemas.OverviewResponseSchema.safeParse(res.body).success).toBe(true);
  expect(res.body.data).toEqual({ pendingPropertyCount: 1, activePropertyCount: 1, userCount: 3, openReportCount: 0 });
});

describe('listings', () => {
  it('lists every status, with filters and search', async () => {
    seedProperty(owner.id, { title: 'Draft villa', propertyType: 'villa' });
    seedProperty(owner.id, { status: 'active' });
    pending();
    const all = await get('/properties');
    expect(schemas.AdminPropertyPageSchema.safeParse(all.body).success).toBe(true);
    expect(all.body.pagination.total).toBe(3);
    expect((await get('/properties?status=active')).body.data).toHaveLength(1);
    expect((await get('/properties?propertyType=villa')).body.data).toHaveLength(1);
    expect((await get('/properties?search=abebe')).body.data).toHaveLength(3);
    expect((await get(`/properties?ownerId=${renter.id}`)).body.data).toHaveLength(0);
    expect((await get('/properties?status=nope')).status).toBe(400);
  });

  it('shows the longest waiting listing first in the review queue', async () => {
    const [newer, older] = [pending(), pending()];
    const review = (submittedAt: string) => ({ submittedAt, reviewedAt: null, reviewedBy: null });
    reviews.set(newer.id, review('2026-12-22T00:00:00Z'));
    reviews.set(older.id, review('2026-12-20T00:00:00Z'));
    const ids = async (query: string) => (await get(`/properties?${query}`)).body.data.map((p: { id: string }) => p.id);
    expect(await ids('status=pending_review')).toEqual([older.id, newer.id]);
    expect(await ids('status=pending_review&sortDirection=desc')).toEqual([newer.id, older.id]);
  });

  it('approves a pending listing and makes it public', async () => {
    const { id, updatedAt } = pending();
    expect((await request(app).get(`/api/v1/properties/${id}`)).status).toBe(404);
    const res = await post(`/properties/${id}/approve`, { updatedAt });
    expect(res.status).toBe(200);
    expect(schemas.AdminPropertyResponseSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.data).toMatchObject({ status: 'active', reviewedBy: { id: admin.id, fullName: 'Meron Admin' } });
    expect((await request(app).get(`/api/v1/properties/${id}`)).status).toBe(200);
    expect((await post(`/properties/${id}/approve`, { updatedAt })).status).toBe(409);
  });

  it('does not approve a listing that changed after the admin opened it', async () => {
    const { id, updatedAt } = pending();
    await request(app).patch(`/api/v1/properties/${id}`).set(as(tokenFor(owner))).send({ monthlyRent: 1 });
    const res = await post(`/properties/${id}/approve`, { updatedAt });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('LISTING_CHANGED');
    expect(store.get(id)!.status).toBe('pending_review');
    expect((await post(`/properties/${id}/approve`, {})).status).toBe(400);
  });

  it('rejects with a reason the owner can read, then the owner can resubmit', async () => {
    const { id } = pending();
    expect((await post(`/properties/${id}/reject`, { reason: '   ' })).status).toBe(400);
    expect((await post(`/properties/${id}/reject`, { reason: 'Photos do not match' })).status).toBe(200);
    const mine = await request(app).get('/api/v1/properties/mine').set(as(tokenFor(owner)));
    expect(mine.body.data[0]).toMatchObject({ status: 'rejected', rejectionReason: 'Photos do not match' });
    const again = await request(app).post(`/api/v1/properties/${id}/submit`).set(as(tokenFor(owner)));
    expect(again.body.data.status).toBe('pending_review');
  });

  it('takes down an approved listing, but not a draft', async () => {
    const active = seedProperty(owner.id, { status: 'active' });
    expect((await post(`/properties/${active.id}/reject`, { reason: 'Reported as a scam' })).status).toBe(200);
    expect((await request(app).get(`/api/v1/properties/${active.id}`)).status).toBe(404);
    const draft = seedProperty(owner.id);
    expect((await post(`/properties/${draft.id}/reject`, { reason: 'No reason' })).status).toBe(409);
  });

  it('returns 404 for unknown listings', async () => {
    expect((await get(`/properties/${UNKNOWN_ID}`)).status).toBe(404);
    expect((await post(`/properties/${UNKNOWN_ID}/reject`, { reason: 'Unknown' })).status).toBe(404);
  });
});

describe('users', () => {
  it('searches and filters the directory', async () => {
    const all = await get('/users');
    expect(schemas.AdminUserPageSchema.safeParse(all.body).success).toBe(true);
    expect(all.body.pagination.total).toBe(3);
    expect((await get('/users?search=OWNER@example')).body.data[0].id).toBe(owner.id);
    expect((await get('/users?role=renter')).body.data).toHaveLength(1);
    expect((await get('/users?verification=unverified')).body.data.map((u: { id: string }) => u.id)).toEqual([owner.id]);
    expect((await get(`/users/${renter.id}`)).body.data.email).toBe('renter@example.com');
    expect((await get(`/users/${UNKNOWN_ID}`)).status).toBe(404);
  });

  it('verifies owners only, and can undo it', async () => {
    expect((await put(`/users/${owner.id}/verification`, { isVerified: true })).body.data.isVerified).toBe(true);
    expect((await put(`/users/${owner.id}/verification`, { isVerified: false })).body.data.isVerified).toBe(false);
    expect((await put(`/users/${renter.id}/verification`, { isVerified: true })).status).toBe(409);
    expect((await put(`/users/${owner.id}/verification`, {})).status).toBe(400);
  });

  it('removes an account: locked out at once, hidden from the list, only once', async () => {
    const ownerToken = tokenFor(owner);
    expect((await post(`/users/${owner.id}/remove`, {})).status).toBe(400);
    const res = await post(`/users/${owner.id}/remove`, { reason: 'Scam listings' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ removalReason: 'Scam listings', removedAt: expect.any(String) });
    expect(removals.get(owner.id)!.by).toBe(admin.id);
    expect(banned).toEqual([owner.id]);

    const me = await request(app).get('/api/v1/auth/me').set(as(ownerToken));
    expect(me.body.error.code).toBe('ACCOUNT_REMOVED');
    expect((await get('/users')).body.pagination.total).toBe(2);
    expect((await get('/users?account=removed')).body.data[0].id).toBe(owner.id);
    expect((await post(`/users/${owner.id}/remove`, { reason: 'Again' })).status).toBe(409);
    expect((await put(`/users/${owner.id}/verification`, { isVerified: true })).status).toBe(409);
  });

  it('still removes the account when the Supabase Auth ban fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(adminRepo, 'banLogin').mockRejectedValueOnce(new Error('auth down'));
    expect((await post(`/users/${renter.id}/remove`, { reason: 'Spam' })).status).toBe(200);
    expect((await get(`/users/${renter.id}`)).body.data.removedAt).not.toBeNull();
  });

  it('never removes admins', async () => {
    const other = seedUser('admin2@example.com', 'secret-pass-1', { role: 'admin' });
    for (const id of [admin.id, other.id]) expect((await post(`/users/${id}/remove`, { reason: 'Coup' })).status).toBe(403);
  });
});
