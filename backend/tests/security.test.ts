import express from 'express';
import { AuthRetryableFetchError, createClient } from '@supabase/supabase-js';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { errorFields, formatLog, logger } from '../src/shared/logger.js';
import { errorHandler } from '../src/shared/middleware/errorHandler.js';
import { requestLogger } from '../src/shared/middleware/requestLogger.js';
import { normalizePhone } from '../src/shared/phone.js';

vi.mock('@supabase/supabase-js', async (original) => ({
  ...(await original<typeof import('@supabase/supabase-js')>()),
  createClient: vi.fn(() => ({ auth: { getUser: async () => ({ data: { user: null }, error: new AuthRetryableFetchError('down', 503) }) } })),
}));

vi.setConfig({ testTimeout: 30_000 }); // reloading the app is slow on a busy machine

/** Loads the app again with other environment variables. */
const load = async (vars: Record<string, string>) => {
  for (const [name, value] of Object.entries(vars)) vi.stubEnv(name, value);
  vi.resetModules();
  return { ...(await import('../src/app.js')), ...(await import('../src/config/supabase.js')) };
};
const supabase = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'public', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_x' };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('phone numbers', () => {
  it('saves every spelling of a number the same way', () => {
    for (const spelling of ['0911223344', '911223344', '251911223344', '+251911223344', '+2510911223344', '00251911223344', '+251 911-22 33 44']) {
      expect(normalizePhone(spelling)).toBe('+251911223344');
    }
    expect(normalizePhone('0711223344')).toBe('+251711223344');
    expect(normalizePhone('+1 202 555 0143')).toBe('+12025550143');
  });

  it('refuses anything else', () => {
    for (const bad of ['', 'abc', '12345', '09112233445', '+25191122334', '0911223344x', '+', '1234567890123456']) {
      expect(normalizePhone(bad)).toBeNull();
    }
  });
});

describe('Swagger password', () => {
  const docs = '/api/docs/openapi.json';

  it('asks for user and password when one is set', async () => {
    const app = createApp({ apiDocs: true, apiDocsPassword: 'docs-pass' });
    const refused = await request(app).get(docs);
    expect(refused.status).toBe(401);
    expect(refused.headers['www-authenticate']).toContain('Basic');
    expect((await request(app).get(docs).auth('dwello', 'wrong')).status).toBe(401);
    expect((await request(app).get(docs).auth('dwello', 'docs-pass')).status).toBe(200);
  });

  it('is never open in production', async () => {
    const without = await load({ NODE_ENV: 'production', API_DOCS_ENABLED: 'true' });
    vi.spyOn(console, 'info').mockImplementation(() => {});
    expect((await request(without.createApp()).get(docs)).status).toBe(404);
    const protectedApp = await load({ API_DOCS_PASSWORD: 'docs-pass' });
    expect((await request(protectedApp.createApp()).get(docs)).status).toBe(401);
  });
});

describe('Supabase', () => {
  it('gets the visitor’s IP address only behind a trusted proxy and with a secret key', async () => {
    const headersSent = () => vi.mocked(createClient).mock.lastCall?.[2]?.global?.headers;
    (await load({ ...supabase, TRUST_PROXY: '1' })).getSupabaseAuthClient('196.188.1.1');
    expect(headersSent()).toEqual({ 'Sb-Forwarded-For': '196.188.1.1' });
    (await load({ TRUST_PROXY: '0' })).getSupabaseAuthClient('196.188.1.1');
    expect(headersSent()).toBeUndefined();
    (await load({ TRUST_PROXY: '1', SUPABASE_SERVICE_ROLE_KEY: 'legacy' })).getSupabaseAuthClient('196.188.1.1');
    expect(headersSent()).toBeUndefined();
  });

  it('being down gives 503, not a 401 that logs users out', async () => {
    const configured = await load(supabase);
    const res = await request(configured.createApp()).get('/api/v1/auth/me').set('Authorization', 'Bearer some-token');
    expect(res.status).toBe(503);
  });
});

describe('responses and logs', () => {
  it('sends a request id, and no-store for personal data only', async () => {
    const open = await request(createApp()).get('/api/v1/health');
    expect(open.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    expect(open.headers['cache-control']).toBeUndefined();
    const auth = await request(createApp()).post('/api/v1/auth/login').send({});
    expect(auth.headers['cache-control']).toBe('no-store');
  });

  it('logs requests and errors with the same id and without private data', async () => {
    const info = vi.spyOn(logger, 'info');
    const error = vi.spyOn(logger, 'error');
    const app = express();
    app.use(requestLogger);
    app.get('/ok', (_req, res) => void res.json({}));
    app.get('/fail', () => {
      throw Object.assign(new Error('boom'), { cause: { code: '23505', details: 'Key (phone)=(+251911223344)' } });
    });
    app.use(errorHandler);

    await request(app).get('/ok?search=abebe@example.com');
    await vi.waitFor(() => expect(info).toHaveBeenCalledWith('GET /ok 200', expect.objectContaining({ ms: expect.any(Number) })));
    const failed = await request(app).get('/fail');
    await vi.waitFor(() => expect(error).toHaveBeenCalledTimes(2));
    for (const [, fields] of error.mock.calls) expect(fields).toMatchObject({ requestId: failed.headers['x-request-id'] });

    const logged = JSON.stringify([info.mock.calls, error.mock.calls]);
    expect(logged).toContain('23505');
    expect(logged).not.toContain('abebe@example.com');
    expect(logged).not.toContain('+251911223344');
  });

  it('writes one JSON object per line in production', () => {
    const line = formatLog('error', 'Failed', errorFields(new Error('two\nlines')), true);
    expect(line).not.toContain('\n');
    expect(JSON.parse(line)).toMatchObject({ level: 'error', message: 'Failed', reason: 'two\nlines' });
  });
});
