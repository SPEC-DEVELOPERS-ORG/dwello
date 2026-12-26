import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthApiError } from '@supabase/supabase-js';
import { adminClient, authClient, resetFakeSupabase, seedUser, state, tokenFor } from './helpers/fakeSupabase.js';

vi.mock('../src/config/supabase.js', async () => {
  const fake = await import('./helpers/fakeSupabase.js');
  return {
    isSupabaseConfigured: () => true,
    getSupabase: () => fake.adminClient,
    getSupabaseAuthClient: () => fake.authClient,
  };
});

const { createApp } = await import('../src/app.js');
const { logger } = await import('../src/shared/logger.js');
const app = createApp({ apiDocs: true });
const api = '/api/v1/auth';
const oldPassword = 'secret-pass-1';
const newPassword = 'another-pass-2';

let user: ReturnType<typeof seedUser>;
let token: string;
const bearer = (t = token) => ({ Authorization: `Bearer ${t}` });
const login = (password: string) => request(app).post(`${api}/login`).send({ email: user.email, password });

beforeEach(() => {
  resetFakeSupabase();
  vi.clearAllMocks();
  user = seedUser('owner@example.com', oldPassword, { role: 'owner', full_name: 'Abebe Kebede', phone: '+251911000001', is_verified: true });
  token = tokenFor(user);
});

describe('PATCH /auth/me', () => {
  const patch = (body: object) => request(app).patch(`${api}/me`).set(bearer()).send(body);

  it('needs a login', async () => {
    expect((await request(app).patch(`${api}/me`).send({ fullName: 'New Name' })).status).toBe(401);
  });

  it('changes only the fields sent and removes the verified badge', async () => {
    const res = await patch({ fullName: '  Abebe Bekele ' });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ fullName: 'Abebe Bekele', phone: '+251911000001', isVerified: false });
  });

  it('removes the badge when the phone changes, and null clears the phone', async () => {
    expect((await patch({ phone: '+251911000002' })).body.user).toMatchObject({ phone: '+251911000002', isVerified: false });
    expect((await patch({ phone: null })).body.user.phone).toBeNull();
  });

  it('keeps the badge when nothing really changed', async () => {
    const res = await patch({ fullName: 'Abebe Kebede', phone: '+251911000001' });
    expect(res.body.user.isVerified).toBe(true);
  });

  it('refuses a phone of another account, active or removed', async () => {
    seedUser('a@example.com', oldPassword, { phone: '+251911000003' });
    seedUser('b@example.com', oldPassword, { phone: '+251911000004', deleted_at: '2026-12-20T00:00:00Z' });
    for (const phone of ['+251911000003', '+251911000004']) expect((await patch({ phone })).status).toBe(409);
    expect(state.profiles[0]).toMatchObject({ phone: '+251911000001', is_verified: true });
  });

  it('sees through other spellings of a phone number', async () => {
    seedUser('b@example.com', oldPassword, { phone: '+251911000004', deleted_at: '2026-12-20T00:00:00Z' });
    expect((await patch({ phone: '0911000004' })).status).toBe(409);
    expect((await patch({ phone: '0911 00 00 01' })).body.user).toMatchObject({ phone: '+251911000001', isVerified: true });
  });

  it('rejects empty, invalid and protected fields', async () => {
    for (const body of [{}, { fullName: 'A' }, { phone: 'abc' }, { role: 'admin' }, { fullName: 'Good Name', isVerified: true }]) {
      expect((await patch(body)).status).toBe(400);
    }
    expect(state.profiles[0]).toMatchObject({ role: 'owner', full_name: 'Abebe Kebede' });
  });
});

describe('POST /auth/change-password', () => {
  const change = (body: object) => request(app).post(`${api}/change-password`).set(bearer()).send(body);

  it('changes the password, logs out every device and returns a working session', async () => {
    const otherDevice = tokenFor(user);
    const res = await change({ currentPassword: oldPassword, newPassword });
    expect(res.status).toBe(200);
    for (const old of [token, otherDevice]) {
      expect((await request(app).get(`${api}/me`).set(bearer(old))).status).toBe(401);
    }
    expect((await request(app).get(`${api}/me`).set(bearer(res.body.session.accessToken))).status).toBe(200);
    expect((await login(oldPassword)).status).toBe(401);
    expect((await login(newPassword)).status).toBe(200);
  });

  it('refuses a wrong current password without ending the session', async () => {
    const res = await change({ currentPassword: 'wrong-pass-9', newPassword });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WRONG_PASSWORD');
    expect(adminClient.auth.admin.updateUserById).not.toHaveBeenCalled();
    expect((await request(app).get(`${api}/me`).set(bearer())).status).toBe(200);
  });

  it('needs a login and a different, long enough password', async () => {
    expect((await request(app).post(`${api}/change-password`).send({ currentPassword: oldPassword, newPassword })).status).toBe(401);
    expect((await change({ currentPassword: oldPassword, newPassword: 'short' })).status).toBe(400);
    expect((await change({ currentPassword: oldPassword, newPassword: oldPassword })).status).toBe(400);
  });
});

describe('forgot and reset password', () => {
  const forgot = (email: string) => request(app).post(`${api}/forgot-password`).send({ email });
  const reset = (t: string, password = newPassword) =>
    request(app).post(`${api}/reset-password`).send({ token: t, newPassword: password });

  it('answers the same for known, unknown and failing emails', async () => {
    const log = vi.spyOn(logger, 'error');
    const known = await forgot(user.email);
    const unknown = await forgot('nobody@example.com');
    authClient.auth.resetPasswordForEmail.mockResolvedValueOnce({
      data: {},
      error: new AuthApiError('slow down', 429, 'over_email_send_rate_limit'),
    });
    const failing = await forgot(user.email);
    expect([known.status, unknown.status, failing.status]).toEqual([202, 202, 202]);
    expect(unknown.body).toEqual(known.body);
    expect(failing.body).toEqual(known.body);
    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(log.mock.calls)).not.toContain(user.email);
    log.mockRestore();
    expect((await forgot('nope')).status).toBe(400);
  });

  it('sets a new password once and logs out every device', async () => {
    await forgot(user.email);
    const resetToken = `reset-${user.id}`;
    expect((await reset(resetToken, 'short')).status).toBe(400); // does not use up the link
    const res = await reset(resetToken);
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
    expect((await request(app).get(`${api}/me`).set(bearer())).status).toBe(401);
    expect((await login(newPassword)).status).toBe(200);
    const again = await reset(resetToken, 'third-pass-33');
    expect(again.status).toBe(400);
    expect(again.body.error.code).toBe('INVALID_RESET_TOKEN');
  });

  it('does not accept an access token as a reset token', async () => {
    expect((await reset(token)).status).toBe(400);
  });

  it('refuses removed accounts', async () => {
    await forgot(user.email);
    state.profiles[0]!.deleted_at = '2026-12-20T00:00:00Z';
    const res = await reset(`reset-${user.id}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_REMOVED');
    expect(adminClient.auth.admin.updateUserById).not.toHaveBeenCalled();
  });
});

it('documents the endpoints in Swagger', async () => {
  const { paths } = (await request(app).get('/api/docs/openapi.json')).body;
  expect(paths['/auth/me']).toHaveProperty('patch');
  for (const path of ['change-password', 'forgot-password', 'reset-password']) expect(paths).toHaveProperty([`/auth/${path}`]);
});
