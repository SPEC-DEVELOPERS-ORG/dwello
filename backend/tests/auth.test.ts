import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
const { requireAuth, requireRole } = await import('../src/shared/auth/middleware.js');
const { errorHandler } = await import('../src/shared/middleware/errorHandler.js');
const { LoginResponseSchema, RegisterResponseSchema } = await import('../src/modules/auth/auth.schemas.js');

const app = createApp({ apiDocs: true });
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

beforeEach(() => {
  resetFakeSupabase();
  vi.clearAllMocks();
});

describe('POST /api/v1/auth/register', () => {
  const valid = { email: 'abebe@example.com', password: 'secret-pass-1', fullName: 'Abebe Kebede', phone: '+251911223344', role: 'owner' };

  it('creates an owner account and returns a session', async () => {
    const res = await request(app).post('/api/v1/auth/register').send(valid);
    expect(res.status).toBe(201);
    expect(RegisterResponseSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.emailConfirmationRequired).toBe(false);
    expect(res.body.user).toMatchObject({ email: valid.email, fullName: 'Abebe Kebede', role: 'owner', phone: valid.phone });
    expect(res.body.session.tokenType).toBe('bearer');
    expect(authClient.auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ options: { data: { full_name: 'Abebe Kebede', phone: valid.phone, role: 'owner' } } }),
    );
  });

  it('defaults role to renter', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ ...valid, role: undefined });
    expect(res.body.user.role).toBe('renter');
  });

  it('rejects admin role and invalid input', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'nope', password: 'short', fullName: 'A', phone: 'abc', role: 'admin' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    const fields = res.body.error.details.map((d: { path: string }) => d.path).sort();
    expect(fields).toEqual(['email', 'fullName', 'password', 'phone', 'role']);
    expect(authClient.auth.signUp).not.toHaveBeenCalled();
  });

  it('returns emailConfirmationRequired when Supabase requires confirmation', async () => {
    state.emailConfirmation = true;
    const res = await request(app).post('/api/v1/auth/register').send(valid);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ emailConfirmationRequired: true, user: null, session: null });
  });

  it('returns 409 for an existing email', async () => {
    seedUser(valid.email, 'whatever-123');
    const res = await request(app).post('/api/v1/auth/register').send({ ...valid, phone: undefined });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('returns 409 when the phone is used by an active account', async () => {
    seedUser('other@example.com', 'whatever-123', { phone: valid.phone });
    const res = await request(app).post('/api/v1/auth/register').send(valid);
    expect(res.status).toBe(409);
    expect(authClient.auth.signUp).not.toHaveBeenCalled();
  });

  it('blocks sign-up with the phone of a removed account', async () => {
    seedUser('scammer@example.com', 'whatever-123', { phone: valid.phone, deleted_at: '2026-12-01T00:00:00Z' });
    const res = await request(app).post('/api/v1/auth/register').send(valid);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_REMOVED');
    expect(authClient.auth.signUp).not.toHaveBeenCalled();
  });
});

describe('POST /api/v1/auth/login', () => {
  it('returns the profile and a session', async () => {
    seedUser('sara@example.com', 'secret-pass-1', { full_name: 'Sara' });
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'sara@example.com', password: 'secret-pass-1' });
    expect(res.status).toBe(200);
    expect(LoginResponseSchema.safeParse(res.body).success).toBe(true);
    expect(res.body.user).toMatchObject({ email: 'sara@example.com', fullName: 'Sara', role: 'renter' });
  });

  it('returns 401 INVALID_CREDENTIALS for a wrong password', async () => {
    seedUser('sara@example.com', 'secret-pass-1');
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'sara@example.com', password: 'wrong' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('returns 403 EMAIL_NOT_CONFIRMED before the email is confirmed', async () => {
    state.emailConfirmation = true;
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'new@example.com', password: 'secret-pass-1', fullName: 'New User' });
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'new@example.com', password: 'secret-pass-1' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('EMAIL_NOT_CONFIRMED');
  });

  it('rejects removed accounts and revokes the session Supabase just issued', async () => {
    seedUser('banned@example.com', 'secret-pass-1', { deleted_at: '2026-12-01T00:00:00Z' });
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'banned@example.com', password: 'secret-pass-1' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_REMOVED');
    expect(res.body.session).toBeUndefined();
    expect(adminClient.auth.admin.signOut).toHaveBeenCalledTimes(1);
    expect(state.tokens.size).toBe(0);
  });
});

describe('POST /api/v1/auth/refresh', () => {
  it('exchanges a refresh token for a new session', async () => {
    seedUser('sara@example.com', 'secret-pass-1');
    const login = await request(app).post('/api/v1/auth/login').send({ email: 'sara@example.com', password: 'secret-pass-1' });
    const res = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: login.body.session.refreshToken });
    expect(res.status).toBe(200);
    expect(res.body.session.accessToken).not.toBe(login.body.session.accessToken);
  });

  it('returns 401 for an unknown refresh token', async () => {
    const res = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: 'nope' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/v1/auth/me and POST /api/v1/auth/logout', () => {
  it('requires a bearer token', async () => {
    expect((await request(app).get('/api/v1/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/v1/auth/me').set('Authorization', 'Basic abc')).status).toBe(401);
    expect((await request(app).get('/api/v1/auth/me').set(bearer('bad-token'))).status).toBe(401);
  });

  it('returns the current user', async () => {
    const user = seedUser('owner@example.com', 'secret-pass-1', { role: 'owner', is_verified: true });
    const res = await request(app).get('/api/v1/auth/me').set(bearer(tokenFor(user)));
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: user.id, role: 'owner', isVerified: true });
  });

  it('rejects a removed account even with a valid token', async () => {
    const user = seedUser('owner@example.com', 'secret-pass-1');
    const token = tokenFor(user);
    state.profiles[0]!.deleted_at = '2026-12-01T00:00:00Z';
    const res = await request(app).get('/api/v1/auth/me').set(bearer(token));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ACCOUNT_REMOVED');
  });

  it('logout revokes the session', async () => {
    const user = seedUser('owner@example.com', 'secret-pass-1');
    const token = tokenFor(user);
    expect((await request(app).post('/api/v1/auth/logout').set(bearer(token))).status).toBe(204);
    expect((await request(app).get('/api/v1/auth/me').set(bearer(token))).status).toBe(401);
  });
});

describe('requireRole', () => {
  const roleApp = express();
  roleApp.get('/owner-only', requireAuth, requireRole('owner', 'admin'), (_req, res) => res.json({ ok: true }));
  roleApp.use(errorHandler);

  it('blocks other roles with 403 FORBIDDEN', async () => {
    const renter = seedUser('r@example.com', 'secret-pass-1');
    const res = await request(roleApp).get('/owner-only').set(bearer(tokenFor(renter)));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows listed roles', async () => {
    const owner = seedUser('o@example.com', 'secret-pass-1', { role: 'owner' });
    const admin = seedUser('a@example.com', 'secret-pass-1', { role: 'admin' });
    expect((await request(roleApp).get('/owner-only').set(bearer(tokenFor(owner)))).status).toBe(200);
    expect((await request(roleApp).get('/owner-only').set(bearer(tokenFor(admin)))).status).toBe(200);
  });
});

describe('Swagger', () => {
  it('documents the auth endpoints, with bearer auth on protected ones', async () => {
    const { body } = await request(app).get('/api/docs/openapi.json');
    for (const path of ['/auth/register', '/auth/login', '/auth/refresh', '/auth/logout', '/auth/me']) {
      expect(body.paths).toHaveProperty([path]);
    }
    expect(body.paths['/auth/me'].get.security).toEqual([{ bearerAuth: [] }]);
    expect(body.paths['/auth/login'].post.security).toBeUndefined();
    expect(body.components.schemas).toHaveProperty('UserProfile');
  });
});
