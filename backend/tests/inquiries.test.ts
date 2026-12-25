import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { inquiries, resetContact } from './helpers/fakeContactRepos.js';
import { resetProperties, seedProperty, store } from './helpers/fakePropertiesRepo.js';
import { resetFakeSupabase, seedUser, state, tokenFor } from './helpers/fakeSupabase.js';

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
const schemas = await import('../src/modules/inquiries/inquiries.schemas.js');

let owner: User;
let otherOwner: User;
let renter: User;
let id: string;
const message = { message: 'Is it still available?' };

beforeEach(() => {
  resetFakeSupabase();
  resetProperties();
  resetContact();
  owner = seedUser('owner@example.com', 'secret-pass-1', { role: 'owner', full_name: 'Abebe Owner', phone: '+251911000000', is_verified: true });
  otherOwner = seedUser('other@example.com', 'secret-pass-1', { role: 'owner', full_name: 'Other Owner' });
  renter = seedUser('renter@example.com', 'secret-pass-1', { full_name: 'Sara Renter', phone: '+251922000000' });
  id = seedProperty(owner.id, { status: 'active' }).id;
});

describe('GET /properties/:id/contact', () => {
  it('shows the phone to logged-in users only', async () => {
    expect((await call('get', `/properties/${id}/contact`)).status).toBe(401);
    const res = await call('get', `/properties/${id}/contact`, renter);
    expect(res.body).toEqual({ data: { fullName: 'Abebe Owner', phone: '+251911000000', isVerified: true } });
    expect(schemas.ContactResponseSchema.safeParse(res.body).success).toBe(true);
  });

  it('never leaks the phone in public listing responses', async () => {
    for (const path of ['/properties', `/properties/${id}`]) {
      const res = await call('get', path);
      expect(res.status).toBe(200);
      expect(res.text).not.toContain('+251911000000');
    }
  });

  it.each(['draft', 'pending_review', 'rejected', 'rented', 'archived'] as const)('hides it for %s listings', async (status) => {
    store.get(id)!.status = status;
    expect((await call('get', `/properties/${id}/contact`, renter)).status).toBe(404);
  });
});

describe('POST /properties/:id/inquiries', () => {
  it('sends one open inquiry per listing', async () => {
    const res = await call('post', `/properties/${id}/inquiries`, renter, message);
    expect(res.status).toBe(201);
    expect(schemas.InquiryResponseSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.data).toMatchObject({ status: 'new', ...message, property: { id } });
    expect((await call('post', `/properties/${id}/inquiries`, renter, message)).status).toBe(409);

    inquiries[0]!.status = 'closed';
    expect((await call('post', `/properties/${id}/inquiries`, renter, message)).status).toBe(201);
  });

  it('checks who asks, about what, and the message', async () => {
    const path = `/properties/${id}/inquiries`;
    expect((await call('post', path, undefined, message)).status).toBe(401);
    expect((await call('post', path, otherOwner, message)).status).toBe(403);
    expect((await call('post', path, renter, { message: '   ' })).status).toBe(400);
    expect((await call('post', path, renter, { message: 'x'.repeat(2001) })).status).toBe(400);
    expect((await call('post', `/properties/${UNKNOWN_ID}/inquiries`, renter, message)).status).toBe(404);
    store.get(id)!.status = 'pending_review';
    expect((await call('post', path, renter, message)).status).toBe(404);
    expect(inquiries).toHaveLength(0);
  });
});

describe('inboxes', () => {
  const send = async (user: User, propertyId = id) =>
    (await call('post', `/properties/${propertyId}/inquiries`, user, message)).body.data.id as string;

  it('shows the owner how to answer: phone, or email when there is no phone', async () => {
    await send(renter);
    await send(seedUser('nophone@example.com', 'secret-pass-1', { full_name: 'No Phone' }));
    const res = await call('get', '/inquiries/received', owner);
    expect(schemas.ReceivedInquiryPageSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.data.map((i: { renter: object }) => i.renter)).toMatchObject([
      { fullName: 'No Phone', phone: null, email: 'nophone@example.com' },
      { fullName: 'Sara Renter', phone: '+251922000000', email: null },
    ]);
  });

  it('keeps inboxes private and filters them', async () => {
    const second = seedProperty(owner.id, { status: 'active' }).id;
    await send(renter);
    await send(renter, second);
    expect((await call('get', '/inquiries/received', otherOwner)).body.pagination.total).toBe(0);
    expect((await call('get', `/inquiries/received?propertyId=${second}`, owner)).body.pagination.total).toBe(1);
    expect((await call('get', '/inquiries/received?status=closed', owner)).body.pagination.total).toBe(0);
    expect((await call('get', '/inquiries/received', renter)).status).toBe(403);
    expect((await call('get', '/inquiries/sent', owner)).status).toBe(403);

    const sent = await call('get', '/inquiries/sent?pageSize=1', renter);
    expect(schemas.InquiryPageSchema.safeParse(sent.body).success).toBe(true);
    expect(sent.body.pagination).toMatchObject({ total: 2, totalPages: 2 });
    expect(sent.body.data[0].property.id).toBe(second);
  });

  it('hides messages from removed accounts', async () => {
    const inquiry = await send(renter);
    state.profiles.find((p) => p.id === renter.id)!.deleted_at = '2026-12-25T00:00:00Z';
    expect((await call('get', '/inquiries/received', owner)).body.pagination.total).toBe(0);
    expect((await call('patch', `/inquiries/${inquiry}/status`, owner, { status: 'read' })).status).toBe(404);
  });

  it('new → read → closed, by the owner of the listing only', async () => {
    const path = `/inquiries/${await send(renter)}/status`;
    expect((await call('patch', path, otherOwner, { status: 'read' })).status).toBe(404);
    expect((await call('patch', path, renter, { status: 'read' })).status).toBe(403);
    expect((await call('patch', path, owner, { status: 'new' })).status).toBe(400);
    expect((await call('patch', path, owner, { status: 'read' })).body.data.status).toBe('read');
    expect((await call('patch', path, owner, { status: 'closed' })).body.data.status).toBe('closed');
    expect((await call('patch', path, owner, { status: 'closed' })).status).toBe(200);
    expect((await call('patch', path, owner, { status: 'read' })).status).toBe(409);
  });
});
