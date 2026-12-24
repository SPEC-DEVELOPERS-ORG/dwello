import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetFakeSupabase, seedUser, tokenFor } from './helpers/fakeSupabase.js';
import { resetProperties, seedProperty, store } from './helpers/fakePropertiesRepo.js';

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
const { PropertyPageSchema, PropertyResponseSchema } = await import('../src/modules/properties/properties.schemas.js');

const app = createApp({ apiDocs: true });
const api = '/api/v1/properties';
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const validBody = {
  title: '2 bedroom apartment in Bole',
  propertyType: 'apartment',
  cityId: 1,
  subCity: 'Bole',
  monthlyRent: 25000,
  bedrooms: 2,
  bathrooms: 1,
  amenities: ['water_tank', 'parking'],
};

let owner: ReturnType<typeof seedUser>;
let otherOwner: ReturnType<typeof seedUser>;
let renter: ReturnType<typeof seedUser>;
let admin: ReturnType<typeof seedUser>;
let ownerToken: string;

beforeEach(() => {
  resetFakeSupabase();
  resetProperties();
  owner = seedUser('owner@example.com', 'secret-pass-1', { role: 'owner', full_name: 'Abebe Owner', is_verified: true });
  otherOwner = seedUser('owner2@example.com', 'secret-pass-1', { role: 'owner' });
  renter = seedUser('renter@example.com', 'secret-pass-1', { role: 'renter' });
  admin = seedUser('admin@example.com', 'secret-pass-1', { role: 'admin' });
  ownerToken = tokenFor(owner);
});

describe('GET /cities', () => {
  it('lists active cities only', async () => {
    const res = await request(app).get('/api/v1/cities');
    expect(res.status).toBe(200);
    expect(res.body.data.map((c: { name: string }) => c.name)).toEqual(['Addis Ababa', 'Jimma']);
  });
});

describe('POST /properties (create)', () => {
  it('creates a draft owned by the caller', async () => {
    const res = await request(app).post(api).set(auth(ownerToken)).send(validBody);
    expect(res.status).toBe(201);
    expect(PropertyResponseSchema.safeParse(res.body).success).toBe(true);
    expect(res.headers.location).toBe(`${api}/${res.body.data.id}`);
    expect(res.body.data).toMatchObject({
      status: 'draft',
      monthlyRent: 25000,
      city: { id: 1, name: 'Addis Ababa' },
      owner: { id: owner.id, fullName: 'Abebe Owner', isVerified: true },
      description: '',
      isFurnished: false,
    });
  });

  it('requires login and the owner role', async () => {
    expect((await request(app).post(api).send(validBody)).status).toBe(401);
    const asRenter = await request(app).post(api).set(auth(tokenFor(renter))).send(validBody);
    expect(asRenter.status).toBe(403);
    const asAdmin = await request(app).post(api).set(auth(tokenFor(admin))).send(validBody);
    expect(asAdmin.status).toBe(403);
  });

  it('validates input', async () => {
    const res = await request(app)
      .post(api)
      .set(auth(ownerToken))
      .send({ title: 'Hi', propertyType: 'castle', cityId: 1, monthlyRent: -5 });
    expect(res.status).toBe(400);
    const paths = res.body.error.details.map((d: { path: string }) => d.path);
    expect(paths).toEqual(expect.arrayContaining(['title', 'propertyType', 'monthlyRent']));

    const halfLocation = await request(app).post(api).set(auth(ownerToken)).send({ ...validBody, latitude: 9 });
    expect(halfLocation.status).toBe(400);
    expect(halfLocation.body.error.details[0].message).toBe('latitude and longitude must be provided together');
  });

  it('rejects unknown or inactive cities', async () => {
    for (const cityId of [999, 9]) {
      const res = await request(app).post(api).set(auth(ownerToken)).send({ ...validBody, cityId });
      expect(res.status).toBe(400);
      expect(res.body.error.details[0]).toMatchObject({ path: 'cityId', message: 'Unknown city' });
    }
  });
});

describe('owner listing lifecycle', () => {
  it('draft → submit → (approved) → edit price → back to review', async () => {
    const created = await request(app).post(api).set(auth(ownerToken)).send(validBody);
    const id = created.body.data.id;

    const submitted = await request(app).post(`${api}/${id}/submit`).set(auth(ownerToken));
    expect(submitted.status).toBe(200);
    expect(submitted.body.data.status).toBe('pending_review');

    const again = await request(app).post(`${api}/${id}/submit`).set(auth(ownerToken));
    expect(again.status).toBe(409);

    // Admin approval happens in the admin module; simulate it here.
    store.get(id)!.status = 'active';

    const typoFix = await request(app).patch(`${api}/${id}`).set(auth(ownerToken)).send({ title: '2 bedroom apartment, Bole' });
    expect(typoFix.body).toMatchObject({ sentBackToReview: false, data: { status: 'active' } });

    const samePrice = await request(app).patch(`${api}/${id}`).set(auth(ownerToken)).send({ monthlyRent: 25000 });
    expect(samePrice.body.sentBackToReview).toBe(false);

    const priceChange = await request(app).patch(`${api}/${id}`).set(auth(ownerToken)).send({ monthlyRent: 30000 });
    expect(priceChange.status).toBe(200);
    expect(priceChange.body).toMatchObject({ sentBackToReview: true, data: { status: 'pending_review', monthlyRent: 30000 } });
  });

  it.each([
    ['cityId', { cityId: 3 }],
    ['subCity', { subCity: 'Kirkos' }],
    ['propertyType', { propertyType: 'house' }],
    ['depositAmount', { depositAmount: 10000 }],
    ['location', { latitude: 9.01, longitude: 38.76 }],
  ])('changing %s on an active listing sends it back to review', async (_name, change) => {
    const p = seedProperty(owner.id, { status: 'active' });
    const res = await request(app).patch(`${api}/${p.id}`).set(auth(ownerToken)).send(change);
    expect(res.status).toBe(200);
    expect(res.body.sentBackToReview).toBe(true);
  });

  it('editing a draft never triggers review', async () => {
    const p = seedProperty(owner.id, { status: 'draft' });
    const res = await request(app).patch(`${api}/${p.id}`).set(auth(ownerToken)).send({ monthlyRent: 99999 });
    expect(res.body).toMatchObject({ sentBackToReview: false, data: { status: 'draft' } });
  });

  it('rejects empty updates and half a location', async () => {
    const p = seedProperty(owner.id);
    expect((await request(app).patch(`${api}/${p.id}`).set(auth(ownerToken)).send({})).status).toBe(400);
    expect((await request(app).patch(`${api}/${p.id}`).set(auth(ownerToken)).send({ latitude: 9 })).status).toBe(400);
  });

  it('resubmitting a rejected listing clears the rejection reason', async () => {
    const p = seedProperty(owner.id, { status: 'rejected', rejectionReason: 'Photos are blurry' });
    const res = await request(app).post(`${api}/${p.id}/submit`).set(auth(ownerToken));
    expect(res.body.data).toMatchObject({ status: 'pending_review', rejectionReason: null });
  });

  it('cannot submit an approved listing', async () => {
    const p = seedProperty(owner.id, { status: 'active' });
    expect((await request(app).post(`${api}/${p.id}/submit`).set(auth(ownerToken))).status).toBe(409);
  });

  it('mark rented only from active; archive from anything but archived', async () => {
    const draft = seedProperty(owner.id);
    expect((await request(app).post(`${api}/${draft.id}/mark-rented`).set(auth(ownerToken))).status).toBe(409);

    const active = seedProperty(owner.id, { status: 'active' });
    const rented = await request(app).post(`${api}/${active.id}/mark-rented`).set(auth(ownerToken));
    expect(rented.body.data.status).toBe('rented');

    const archived = await request(app).post(`${api}/${active.id}/archive`).set(auth(ownerToken));
    expect(archived.body.data.status).toBe('archived');
    expect((await request(app).post(`${api}/${active.id}/archive`).set(auth(ownerToken))).status).toBe(409);

    const relist = await request(app).post(`${api}/${active.id}/submit`).set(auth(ownerToken));
    expect(relist.body.data.status).toBe('pending_review');
  });

  it('only drafts can be deleted', async () => {
    const draft = seedProperty(owner.id);
    const pending = seedProperty(owner.id, { status: 'pending_review' });
    expect((await request(app).delete(`${api}/${pending.id}`).set(auth(ownerToken))).status).toBe(409);
    expect((await request(app).delete(`${api}/${draft.id}`).set(auth(ownerToken))).status).toBe(204);
    expect(store.has(draft.id)).toBe(false);
  });

  it("owners cannot touch other owners' listings (404, no existence leak)", async () => {
    const theirs = seedProperty(otherOwner.id, { status: 'active' });
    const token = ownerToken;
    expect((await request(app).patch(`${api}/${theirs.id}`).set(auth(token)).send({ monthlyRent: 1 })).status).toBe(404);
    expect((await request(app).post(`${api}/${theirs.id}/archive`).set(auth(token))).status).toBe(404);
    expect((await request(app).delete(`${api}/${theirs.id}`).set(auth(token))).status).toBe(404);
    expect(store.get(theirs.id)!.monthlyRent).toBe(20000);
  });

  it('rejects malformed ids', async () => {
    const res = await request(app).post(`${api}/not-a-uuid/submit`).set(auth(ownerToken));
    expect(res.status).toBe(400);
  });
});

describe('GET /properties/mine', () => {
  it("lists only the caller's listings, filterable by status", async () => {
    seedProperty(owner.id, { status: 'draft' });
    seedProperty(owner.id, { status: 'active' });
    seedProperty(otherOwner.id, { status: 'active' });

    const all = await request(app).get(`${api}/mine`).set(auth(ownerToken));
    expect(all.status).toBe(200);
    expect(PropertyPageSchema.safeParse(all.body).success).toBe(true);
    expect(all.body.pagination.total).toBe(2);
    expect(all.body.data.every((p: { owner: { id: string } }) => p.owner.id === owner.id)).toBe(true);

    const drafts = await request(app).get(`${api}/mine?status=draft`).set(auth(ownerToken));
    expect(drafts.body.data).toHaveLength(1);
  });

  it('is owner-only', async () => {
    expect((await request(app).get(`${api}/mine`).set(auth(tokenFor(renter)))).status).toBe(403);
  });
});

describe('public search GET /properties', () => {
  beforeEach(() => {
    seedProperty(owner.id, { status: 'active', title: 'Cheap studio', propertyType: 'studio', monthlyRent: 8000, bedrooms: 0, subCity: 'Kirkos' });
    seedProperty(owner.id, { status: 'active', title: 'Bole family flat', monthlyRent: 30000, bedrooms: 3, isFurnished: true, subCity: 'Bole' });
    seedProperty(owner.id, { status: 'active', title: 'Jimma house', propertyType: 'house', city: { id: 3, name: 'Jimma' }, subCity: null, monthlyRent: 12000, bedrooms: 3 });
    seedProperty(owner.id, { status: 'pending_review', title: 'Hidden pending', monthlyRent: 15000 });
    seedProperty(owner.id, { status: 'draft', title: 'Hidden draft' });
    seedProperty(owner.id, { status: 'rented', title: 'Hidden rented' });
  });

  const titles = (res: request.Response) => res.body.data.map((p: { title: string }) => p.title);

  it('returns only approved listings, newest first, without login', async () => {
    const res = await request(app).get(api);
    expect(res.status).toBe(200);
    expect(PropertyPageSchema.safeParse(res.body).success).toBe(true);
    expect(titles(res)).toEqual(['Jimma house', 'Bole family flat', 'Cheap studio']);
    expect(res.body.pagination).toEqual({ page: 1, pageSize: 20, total: 3, totalPages: 1 });
  });

  it('filters by city, sub-city, type, price, bedrooms and furnished', async () => {
    expect(titles(await request(app).get(`${api}?cityId=3`))).toEqual(['Jimma house']);
    expect(titles(await request(app).get(`${api}?subCity=bOl`))).toEqual(['Bole family flat']);
    expect(titles(await request(app).get(`${api}?propertyType=studio`))).toEqual(['Cheap studio']);
    expect(titles(await request(app).get(`${api}?minPrice=10000&maxPrice=20000`))).toEqual(['Jimma house']);
    expect(titles(await request(app).get(`${api}?minBedrooms=3&sort=price_asc`))).toEqual(['Jimma house', 'Bole family flat']);
    expect(titles(await request(app).get(`${api}?furnished=true`))).toEqual(['Bole family flat']);
    expect(titles(await request(app).get(`${api}?furnished=false&sort=price_desc`))).toEqual(['Jimma house', 'Cheap studio']);
  });

  it('pages results', async () => {
    const res = await request(app).get(`${api}?pageSize=2&page=2&sort=price_asc`);
    expect(titles(res)).toEqual(['Bole family flat']);
    expect(res.body.pagination).toEqual({ page: 2, pageSize: 2, total: 3, totalPages: 2 });
  });

  it('validates filters', async () => {
    for (const q of ['minPrice=500&maxPrice=100', 'pageSize=500', 'sort=random', 'furnished=yes', 'propertyType=castle']) {
      expect((await request(app).get(`${api}?${q}`)).status, q).toBe(400);
    }
  });
});

describe('GET /properties/:id', () => {
  it('shows active listings to anyone', async () => {
    const p = seedProperty(owner.id, { status: 'active' });
    const res = await request(app).get(`${api}/${p.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(p.id);
    expect(res.body.data).not.toHaveProperty('ownerId');
  });

  it('hides unpublished listings except from their owner and admins', async () => {
    const p = seedProperty(owner.id, { status: 'pending_review' });
    expect((await request(app).get(`${api}/${p.id}`)).status).toBe(404);
    expect((await request(app).get(`${api}/${p.id}`).set(auth(tokenFor(renter)))).status).toBe(404);
    expect((await request(app).get(`${api}/${p.id}`).set(auth(tokenFor(otherOwner)))).status).toBe(404);
    expect((await request(app).get(`${api}/${p.id}`).set(auth(ownerToken))).status).toBe(200);
    expect((await request(app).get(`${api}/${p.id}`).set(auth(tokenFor(admin)))).status).toBe(200);
  });

  it('rejects an invalid token instead of silently treating the caller as anonymous', async () => {
    const p = seedProperty(owner.id, { status: 'active' });
    expect((await request(app).get(`${api}/${p.id}`).set(auth('expired-token'))).status).toBe(401);
  });

  it('returns 404 for unknown ids', async () => {
    expect((await request(app).get(`${api}/10000000-0000-4000-8000-999999999999`)).status).toBe(404);
  });
});

describe('Swagger', () => {
  it('documents the properties and cities endpoints', async () => {
    const { body } = await request(app).get('/api/docs/openapi.json');
    expect(Object.keys(body.paths)).toEqual(
      expect.arrayContaining([
        '/cities',
        '/properties',
        '/properties/{id}',
        '/properties/mine',
        '/properties/{id}/submit',
        '/properties/{id}/archive',
        '/properties/{id}/mark-rented',
      ]),
    );
    expect(Object.keys(body.paths['/properties/{id}'])).toEqual(expect.arrayContaining(['get', 'patch', 'delete']));
    expect(body.paths['/properties'].post.security).toEqual([{ bearerAuth: [] }]);
  });
});
