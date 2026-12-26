import express from 'express';
import request from 'supertest';
import { expect, it } from 'vitest';
import { errorHandler } from '../src/shared/middleware/errorHandler.js';
import { createApp } from '../src/app.js';
import { ipRateLimit, userRateLimit } from '../src/shared/middleware/rateLimit.js';

it('counts requests per user, not per IP', async () => {
  const app = express();
  app.use((req, _res, next) => {
    req.user = { id: req.headers['x-user'] } as NonNullable<typeof req.user>;
    next();
  });
  app.get('/', userRateLimit(2, true), (_req, res) => void res.json({ ok: true }));
  app.use(errorHandler);

  const get = (user: string) => request(app).get('/').set('x-user', user);
  expect((await get('a')).status).toBe(200);
  expect((await get('a')).status).toBe(200);
  const blocked = await get('a');
  expect(blocked.status).toBe(429);
  expect(blocked.body.error.code).toBe('TOO_MANY_REQUESTS');
  expect((await get('b')).status).toBe(200);
});

it('counts requests per IP address, as reported by the trusted proxy', async () => {
  const app = express();
  app.set('trust proxy', 1);
  app.get('/', ipRateLimit(1, 60, true), (_req, res) => void res.json({ ok: true }));
  app.use(errorHandler);

  const get = (forwardedFor: string) => request(app).get('/').set('X-Forwarded-For', forwardedFor);
  expect((await get('196.188.1.1')).status).toBe(200);
  const blocked = await get('196.188.1.1');
  expect(blocked.status).toBe(429);
  expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
  expect((await get('9.9.9.9, 196.188.1.1')).status).toBe(429); // an address made up by the client does not help
  expect((await get('196.188.1.2')).status).toBe(200);
});

it('limits the whole API', async () => {
  const res = await request(createApp({ rateLimits: true })).get('/api/v1/health');
  expect(res.headers['ratelimit-policy']).toContain('q=600');
});
