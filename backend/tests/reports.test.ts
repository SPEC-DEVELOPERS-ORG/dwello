import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { reports, resetContact } from './helpers/fakeContactRepos.js';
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
vi.mock('../src/modules/inquiries/inquiries.repository.js', async () => (await import('./helpers/fakeContactRepos.js')).inquiriesRepo);
vi.mock('../src/modules/reports/reports.repository.js', async () => (await import('./helpers/fakeContactRepos.js')).reportsRepo);

const { createApp } = await import('../src/app.js');
const app = createApp({ apiDocs: true });
type User = ReturnType<typeof seedUser>;
const call = (method: 'get' | 'post' | 'patch', path: string, user?: User, body?: object) => {
  const req = request(app)[method](`/api/v1${path}`);
  if (user) req.set({ Authorization: `Bearer ${tokenFor(user)}` });
  return body ? req.send(body) : req;
};
const UNKNOWN_ID = '99999999-0000-4000-8000-000000000000';
const schemas = await import('../src/modules/reports/reports.schemas.js');

let admin: User;
let owner: User;
let renter: User;
let id: string;
const scam = { reason: 'scam', details: 'Asked for a deposit before a visit' };
const report = (user: User | undefined, body: object = scam, propertyId = id) =>
  call('post', `/properties/${propertyId}/reports`, user, body);

beforeEach(() => {
  resetFakeSupabase();
  resetProperties();
  resetContact();
  admin = seedUser('admin@example.com', 'secret-pass-1', { role: 'admin', full_name: 'Meron Admin' });
  owner = seedUser('owner@example.com', 'secret-pass-1', { role: 'owner', full_name: 'Abebe Owner' });
  renter = seedUser('renter@example.com', 'secret-pass-1', { full_name: 'Sara Renter' });
  id = seedProperty(owner.id, { status: 'active', title: 'Villa in Bole' }).id;
});

describe('POST /properties/:id/reports', () => {
  it('saves one open report per user and listing', async () => {
    const res = await report(renter);
    expect(res.status).toBe(201);
    expect(schemas.ReportResponseSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.data).toMatchObject({ ...scam, status: 'open' });
    expect((await report(renter, { reason: 'fake_photos' })).status).toBe(409);
    const otherOwner = seedUser('other@example.com', 'secret-pass-1', { role: 'owner' });
    expect((await report(otherOwner, { reason: 'fake_photos' })).status).toBe(201);
  });

  it('checks the user and the input', async () => {
    expect((await report(undefined)).status).toBe(401);
    expect((await report(owner)).status).toBe(403);
    expect((await report(renter, { reason: 'ugly' })).status).toBe(400);
    expect((await report(renter, { reason: 'other' })).status).toBe(400);
    expect((await report(renter, scam, UNKNOWN_ID)).status).toBe(404);
    expect(reports).toHaveLength(0);
  });

  it('still accepts reports after the owner hides the listing, but not for never-public ones', async () => {
    store.get(id)!.status = 'archived';
    expect((await report(renter)).status).toBe(201);
    const pending = seedProperty(owner.id, { status: 'pending_review' }).id;
    expect((await report(renter, scam, pending)).status).toBe(404);
  });
});

describe('admin reports', () => {
  const setStatus = (reportId: string, body: object, user = admin) =>
    call('patch', `/admin/reports/${reportId}/status`, user, body);

  it('lists reports with their listing, owner and reporter', async () => {
    await report(renter);
    const res = await call('get', '/admin/reports', admin);
    expect(schemas.AdminReportPageSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.data[0]).toMatchObject({
      property: { id, title: 'Villa in Bole', status: 'active', owner: { fullName: 'Abebe Owner' } },
      reporter: { fullName: 'Sara Renter' },
      reviewedBy: null,
      resolutionNote: null,
    });
  });

  it('filters, searches and sorts', async () => {
    await report(renter);
    await report(renter, { reason: 'duplicate' }, seedProperty(owner.id, { status: 'active', title: 'Studio' }).id);
    const total = async (query: string) => (await call('get', `/admin/reports?${query}`, admin)).body.pagination.total;
    expect(await total('reason=scam')).toBe(1);
    expect(await total('status=resolved')).toBe(0);
    expect(await total(`propertyId=${id}`)).toBe(1);
    expect(await total('search=villa')).toBe(1);
    expect(await total('search=deposit')).toBe(1);
    const first = async (query: string) => (await call('get', `/admin/reports?${query}`, admin)).body.data[0].reason;
    expect(await first('')).toBe('duplicate');
    expect(await first('sortDirection=asc')).toBe('scam');
    expect((await call('get', '/admin/reports?reason=nope', admin)).status).toBe(400);
  });

  it('records who decided, with an optional note', async () => {
    const reportId = (await report(renter)).body.data.id;
    expect((await setStatus(reportId, { status: 'reviewing', note: 'x' })).status).toBe(400);
    const res = await setStatus(reportId, { status: 'resolved', note: 'Listing taken down' });
    expect(schemas.AdminReportResponseSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.data).toMatchObject({ status: 'resolved', resolutionNote: 'Listing taken down', reviewedBy: { fullName: 'Meron Admin' } });
    expect((await call('get', `/admin/reports/${reportId}`, admin)).body.data.status).toBe('resolved');
    expect((await setStatus(UNKNOWN_ID, { status: 'resolved' })).status).toBe(404);
  });

  it('cannot reopen a report when the same user has a newer open one', async () => {
    const first = (await report(renter)).body.data.id;
    await setStatus(first, { status: 'dismissed' });
    expect((await report(renter)).status).toBe(201);
    expect((await setStatus(first, { status: 'open' })).status).toBe(409);
  });
});
