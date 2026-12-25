import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { favoritesRepo, resetFavorites, saved } from './helpers/fakeFavoritesRepo.js';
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
vi.mock('../src/modules/favorites/favorites.repository.js', async () => (await import('./helpers/fakeFavoritesRepo.js')).favoritesRepo);
vi.mock('../src/modules/properties/properties.repository.js', async () => (await import('./helpers/fakePropertiesRepo.js')).propertiesRepo);

const { createApp } = await import('../src/app.js');
const { FavoritePageSchema } = await import('../src/modules/favorites/favorites.schemas.js');
const { ComparePropertiesResponseSchema } = await import('../src/modules/properties/properties.schemas.js');

const app = createApp({ apiDocs: true });
const api = '/api/v1/favorites';
const compareUrl = '/api/v1/properties/compare';
const missingId = '99999999-0000-4000-8000-000000000000';

let owner: ReturnType<typeof seedUser>;
let renter: ReturnType<typeof seedUser>;
let token: string;

const as = (method: 'get' | 'put' | 'delete', path: string, t = token) =>
  request(app)[method](path).set({ Authorization: `Bearer ${t}` });
const active = () => seedProperty(owner.id, { status: 'active' });

beforeEach(() => {
  resetFakeSupabase();
  resetProperties();
  resetFavorites();
  owner = seedUser('owner@example.com', 'secret-pass-1', { role: 'owner' });
  renter = seedUser('renter@example.com', 'secret-pass-1', { role: 'renter' });
  token = tokenFor(renter);
});

describe('favorites', () => {
  it('needs a login on every endpoint', async () => {
    const { id } = active();
    const responses = await Promise.all([
      request(app).get(api),
      request(app).get(`${api}/ids`),
      request(app).put(`${api}/${id}`),
      request(app).delete(`${api}/${id}`),
    ]);
    expect(responses.map((res) => res.status)).toEqual([401, 401, 401, 401]);
  });

  it('saves listings and lists the last saved first', async () => {
    const [a, b] = [active(), active()];
    expect((await as('put', `${api}/${a.id}`)).status).toBe(204);
    expect((await as('put', `${api}/${b.id}`)).status).toBe(204);

    const res = await as('get', api);
    expect(res.status).toBe(200);
    expect(FavoritePageSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.data.map((f: { property: { id: string } }) => f.property.id)).toEqual([b.id, a.id]);
    expect((await as('get', `${api}/ids`)).body).toEqual({ data: [b.id, a.id] });
  });

  it('pages the list', async () => {
    const listings = [active(), active(), active()];
    for (const { id } of listings) await as('put', `${api}/${id}`);
    const res = await as('get', `${api}?page=2&pageSize=2`);
    expect(res.body.data.map((f: { propertyId: string }) => f.propertyId)).toEqual([listings[0]!.id]);
    expect(res.body.pagination).toMatchObject({ page: 2, pageSize: 2, total: 3 });
  });

  it('saving twice keeps one entry, removing twice is fine', async () => {
    const { id } = active();
    await as('put', `${api}/${id}`);
    expect((await as('put', `${api}/${id}`)).status).toBe(204);
    expect(saved).toHaveLength(1);
    expect((await as('delete', `${api}/${id}`)).status).toBe(204);
    expect((await as('delete', `${api}/${id}`)).status).toBe(204);
    expect(saved).toHaveLength(0);
  });

  it('keeps each user’s list private', async () => {
    const { id } = active();
    await as('put', `${api}/${id}`);
    const other = tokenFor(owner);
    expect((await as('get', api, other)).body.data).toEqual([]);
    await as('delete', `${api}/${id}`, other);
    expect(saved).toHaveLength(1);
  });

  it('only saves public listings', async () => {
    const draft = seedProperty(owner.id);
    expect((await as('put', `${api}/${draft.id}`)).status).toBe(404);
    expect((await as('put', `${api}/${draft.id}`, tokenFor(owner))).status).toBe(404);
    expect((await as('put', `${api}/${missingId}`)).status).toBe(404);
    expect((await as('put', `${api}/not-an-id`)).status).toBe(400);
  });

  it('hides the details of a listing that is no longer public, until it returns', async () => {
    const { id } = active();
    await as('put', `${api}/${id}`);
    store.get(id)!.status = 'rented';
    expect((await as('get', api)).body.data).toEqual([expect.objectContaining({ propertyId: id, property: null })]);
    expect((await as('put', `${api}/${id}`)).status).toBe(204);
    store.get(id)!.status = 'active';
    expect((await as('get', api)).body.data[0].property.id).toBe(id);
  });

  it('stops at 100 saved listings', async () => {
    for (let i = 0; i < 100; i++) await favoritesRepo.add(renter.id, active().id);
    const res = await as('put', `${api}/${active().id}`);
    expect(res.status).toBe(409);
    expect((await as('get', `${api}/ids`)).body.data).toHaveLength(100);
  });
});

describe('GET /properties/compare', () => {
  const compare = (...ids: string[]) => request(app).get(compareUrl).query({ ids: ids.join(',') });

  it('is public and returns listings in the requested order', async () => {
    const [a, b, c] = [active(), active(), active()];
    const res = await compare(c.id, a.id, b.id);
    expect(res.status).toBe(200);
    expect(ComparePropertiesResponseSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.data.map((p: { id: string }) => p.id)).toEqual([c.id, a.id, b.id]);
    expect(res.body.unavailableIds).toEqual([]);
  });

  it('names unavailable listings without revealing them', async () => {
    const a = active();
    const draft = seedProperty(owner.id, { title: 'Secret draft' });
    const res = await compare(draft.id, a.id, missingId);
    expect(res.status).toBe(200);
    expect(res.body.data.map((p: { id: string }) => p.id)).toEqual([a.id]);
    expect(res.body.unavailableIds).toEqual([draft.id, missingId]);
    expect(JSON.stringify(res.body)).not.toContain('Secret draft');
  });

  it('accepts 2 to 4 different ids only', async () => {
    const ids = Array.from({ length: 5 }, () => active().id);
    expect((await compare(...ids.slice(0, 4))).status).toBe(200);
    expect((await compare(...ids)).status).toBe(400);
    expect((await compare(ids[0]!)).status).toBe(400);
    expect((await compare(ids[0]!, ids[0]!)).status).toBe(400);
    expect((await compare(ids[0]!, 'nope')).status).toBe(400);
    expect((await request(app).get(compareUrl)).status).toBe(400);
  });
});

it('documents the endpoints in Swagger', async () => {
  const { paths } = (await request(app).get('/api/docs/openapi.json')).body;
  for (const path of ['/favorites', '/favorites/ids', '/favorites/{propertyId}', '/properties/compare']) {
    expect(paths).toHaveProperty([path]);
  }
});
