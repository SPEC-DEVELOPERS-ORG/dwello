import request from 'supertest';
import sharp from 'sharp';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetFakeSupabase, seedUser, state, tokenFor } from './helpers/fakeSupabase.js';
import { photosRepo, resetProperties, seedProperty, store } from './helpers/fakePropertiesRepo.js';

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
const { PropertyResponseSchema } = await import('../src/modules/properties/properties.schemas.js');
const app = createApp({ apiDocs: true });

const image = (width = 40, height = 20) => sharp({ create: { width, height, channels: 3, background: '#2a6' } });
const jpeg = await image().jpeg().toBuffer();

let owner: ReturnType<typeof seedUser>;
let token: string;
let id: string;

const url = (suffix = '', listing = id) => `/api/v1/properties/${listing}/photos${suffix}`;
const upload = (file: Buffer = jpeg, type = 'image/jpeg', as = token, listing = id) =>
  request(app).post(url('', listing)).set('Authorization', `Bearer ${as}`).set('Content-Type', type).send(file);
const uploadMany = async (n: number): Promise<string[]> => {
  const ids: string[] = [];
  for (let i = 0; i < n; i++) ids.push((await upload()).body.data.id);
  return ids;
};
const reorder = (photoIds: unknown, as = token) =>
  request(app).put(url('/order')).set('Authorization', `Bearer ${as}`).send({ photoIds });
const del = (photoId: string, as = token) =>
  request(app).delete(url(`/${photoId}`)).set('Authorization', `Bearer ${as}`);

beforeEach(() => {
  vi.restoreAllMocks();
  resetFakeSupabase();
  resetProperties();
  owner = seedUser('owner@example.com', 'secret-pass-1', { role: 'owner' });
  token = tokenFor(owner);
  id = seedProperty(owner.id).id;
});

describe('POST /properties/:id/photos', () => {
  it('stores the photo as WebP and shows it on the listing, cover first', async () => {
    const first = await upload();
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({ data: { position: 0 }, sentBackToReview: false });
    expect((await upload()).body.data.position).toBe(1);

    const [path, file] = [...state.files][0]!;
    expect(path).toMatch(new RegExp(`^properties/${id}/[0-9a-f-]{36}\\.webp$`));
    expect(file.contentType).toBe('image/webp');
    expect((await sharp(file.body).metadata()).format).toBe('webp');

    const listing = await request(app).get(`/api/v1/properties/${id}`).set('Authorization', `Bearer ${token}`);
    expect(PropertyResponseSchema.safeParse(listing.body).success).toBe(true);
    expect(listing.body.data.photos).toHaveLength(2);
    expect(listing.body.data.photos[0]).toEqual(first.body.data);
    expect(first.body.data.url).toContain(path);
  });

  it('accepts PNG and WebP', async () => {
    expect((await upload(await image().png().toBuffer(), 'image/png')).status).toBe(201);
    expect((await upload(await image().webp().toBuffer(), 'image/webp')).status).toBe(201);
  });

  it('removes GPS metadata, turns the photo upright and limits its size', async () => {
    const phonePhoto = await image(3000, 1500)
      .jpeg()
      .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '9/1 0/1 0/1' } })
      .withMetadata({ orientation: 6 })
      .toBuffer();
    expect((await sharp(phonePhoto).metadata()).exif).toBeDefined();

    expect((await upload(phonePhoto)).status).toBe(201);
    const stored = await sharp([...state.files.values()][0]!.body).metadata();
    expect(stored.exif).toBeUndefined();
    expect([stored.width, stored.height]).toEqual([960, 1920]);
  });

  it('rejects files that are not real images', async () => {
    const fakes = [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), Buffer.from('hello'), jpeg.subarray(0, 30)];
    for (const file of fakes) expect((await upload(file)).status).toBe(400);
    expect(state.files.size).toBe(0);
  });

  it('rejects images above 50 megapixels with a clear message', async () => {
    const res = await upload(await image(8000, 6300).png().toBuffer(), 'image/png');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('50 megapixels');
  });

  it('rejects other content types, an empty body and files over 5 MB', async () => {
    expect((await upload(jpeg, 'application/pdf')).status).toBe(415);
    const empty = await request(app).post(url()).set('Authorization', `Bearer ${token}`);
    expect(empty.status).toBe(415);
    const large = await upload(Buffer.alloc(5 * 1024 * 1024 + 1));
    expect(large.status).toBe(413);
    expect(large.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('allows at most 10 photos', async () => {
    await uploadMany(10);
    expect((await upload()).status).toBe(409);
    expect(state.files.size).toBe(10);
  });

  it('removes the file again when the database refuses the photo', async () => {
    vi.spyOn(photosRepo, 'add').mockRejectedValueOnce(photosRepo.photoLimitReached());
    expect((await upload()).status).toBe(409);
    expect(state.files.size).toBe(0);
  });

  it('sends an approved listing back to review', async () => {
    store.get(id)!.status = 'active';
    expect((await upload()).body.sentBackToReview).toBe(true);
    expect(store.get(id)!.status).toBe('pending_review');
  });
});

describe('PUT /properties/:id/photos/order', () => {
  it('changes the order and cover without a new review', async () => {
    const [a, b, c] = await uploadMany(3);
    store.get(id)!.status = 'active';
    const res = await reorder([c, a, b]);
    expect(res.status).toBe(200);
    expect(res.body.data.map((p: { id: string; position: number }) => [p.id, p.position])).toEqual([[c, 0], [a, 1], [b, 2]]);
    expect(store.get(id)!.status).toBe('active');
  });

  it('needs every photo id of the listing', async () => {
    const [a] = await uploadMany(2);
    for (const ids of [[a], [a, a], [], ['nope']]) expect((await reorder(ids)).status).toBe(400);
  });
});

describe('DELETE photos', () => {
  it('removes the file and makes the next photo the cover', async () => {
    const [a, b] = await uploadMany(2);
    const res = await del(a!);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ data: [{ id: b, position: 0 }], sentBackToReview: false });
    expect(state.files.size).toBe(1);
    expect((await del(a!)).status).toBe(404);
  });

  it('sends an approved listing back to review', async () => {
    const [a] = await uploadMany(1);
    store.get(id)!.status = 'active';
    expect((await del(a!)).body.sentBackToReview).toBe(true);
    expect(store.get(id)!.status).toBe('pending_review');
  });

  it('deleting a draft listing also removes its files', async () => {
    await uploadMany(2);
    const res = await request(app).delete(`/api/v1/properties/${id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(204);
    expect(state.files.size).toBe(0);
  });
});

describe('permissions', () => {
  it('only the listing owner can manage its photos', async () => {
    const [a] = await uploadMany(1);
    const other = tokenFor(seedUser('other@example.com', 'secret-pass-1', { role: 'owner' }));
    const renter = tokenFor(seedUser('renter@example.com', 'secret-pass-1'));
    for (const [as, status] of [[other, 404], [renter, 403], ['bad-token', 401]] as const) {
      expect((await upload(jpeg, 'image/jpeg', as)).status).toBe(status);
      expect((await reorder([a], as)).status).toBe(status);
      expect((await del(a!, as)).status).toBe(status);
    }
    expect(state.files.size).toBe(1);
  });
});

it('documents the photo endpoints', async () => {
  const { paths } = (await request(app).get('/api/docs/openapi.json')).body;
  expect(paths['/properties/{id}/photos'].post.requestBody.content['image/jpeg'].schema.format).toBe('binary');
  expect(paths['/properties/{id}/photos/order'].put).toBeDefined();
  expect(paths['/properties/{id}/photos/{photoId}'].delete).toBeDefined();
});
