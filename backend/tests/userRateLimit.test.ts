import express from 'express';
import request from 'supertest';
import { expect, it } from 'vitest';
import { errorHandler } from '../src/shared/middleware/errorHandler.js';
import { userRateLimit } from '../src/shared/middleware/userRateLimit.js';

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
