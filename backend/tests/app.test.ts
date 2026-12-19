import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { HealthResponseSchema } from '../src/modules/health/health.schemas.js';

const app = createApp({ apiDocs: true });

describe('GET /api/v1/health', () => {
  it('returns 200 with a body matching the documented schema', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(HealthResponseSchema.safeParse(res.body).success).toBe(true);
  });

  it('sends security headers', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('allows configured CORS origins only', async () => {
    const allowed = await request(app).get('/api/v1/health').set('Origin', 'http://localhost:5174');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5174');
    const blocked = await request(app).get('/api/v1/health').set('Origin', 'http://evil.example');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('error format', () => {
  it('returns 404 NOT_FOUND for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route GET /api/v1/does-not-exist not found' },
    });
  });

  it('old unversioned /api/health is gone', async () => {
    expect((await request(app).get('/api/health')).status).toBe(404);
  });

  it('returns 400 INVALID_JSON for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"bad json');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('without Supabase configured', () => {
  it('auth endpoints return 503 SERVICE_UNAVAILABLE instead of crashing', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'a@example.com', password: 'x' });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
  });
});

describe('Swagger docs', () => {
  it('serves the OpenAPI document with modules registered', async () => {
    const res = await request(app).get('/api/docs/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.1.0');
    expect(res.body.servers[0].url).toBe('/api/v1');
    expect(res.body.paths['/health'].get.tags).toContain('Health');
    expect(res.body.components.schemas).toHaveProperty('HealthResponse');
    expect(res.body.components.schemas).toHaveProperty('ErrorResponse');
    expect(res.body.components.securitySchemes).toHaveProperty('bearerAuth');
  });

  it('serves Swagger UI', async () => {
    const res = await request(app).get('/api/docs/').redirects(1);
    expect(res.status).toBe(200);
    expect(res.text).toContain('swagger-ui');
  });

  it('can be disabled', async () => {
    const res = await request(createApp({ apiDocs: false })).get('/api/docs/openapi.json');
    expect(res.status).toBe(404);
  });
});
