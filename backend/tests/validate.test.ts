import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { AppError } from '../src/shared/errors/AppError.js';
import { errorHandler } from '../src/shared/middleware/errorHandler.js';
import { validate } from '../src/shared/middleware/validate.js';

// Small app that uses the middleware the way a module route would.
const app = express();
app.use(express.json());
app.post(
  '/items/:id',
  validate({
    params: z.object({ id: z.uuid() }),
    query: z.object({ limit: z.coerce.number().int().min(1).max(50).default(10) }),
    body: z.object({ title: z.string().min(5) }),
  }),
  (req, res) => res.json(req.validated),
);
app.get('/boom', () => {
  throw AppError.forbidden();
});
app.get('/crash', () => {
  throw new Error('secret internals');
});
app.use(errorHandler);

const ID = '3f1c2b9e-8a4d-4c6e-9b1a-2d3e4f5a6b7c';

describe('validate middleware', () => {
  it('passes parsed and coerced data to the handler', async () => {
    const res = await request(app).post(`/items/${ID}?limit=5`).send({ title: 'Nice flat', extra: 'x' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ params: { id: ID }, query: { limit: 5 }, body: { title: 'Nice flat' } });
  });

  it('applies defaults', async () => {
    const res = await request(app).post(`/items/${ID}`).send({ title: 'Nice flat' });
    expect(res.body.query).toEqual({ limit: 10 });
  });

  it('reports every invalid field with its location', async () => {
    const res = await request(app).post('/items/not-a-uuid?limit=500').send({ title: 'Hi' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    const where = res.body.error.details.map((d: { location: string; path: string }) => `${d.location}.${d.path}`);
    expect(where).toEqual(['params.id', 'query.limit', 'body.title']);
  });
});

describe('error handler', () => {
  it('maps AppError to its status and code', async () => {
    const res = await request(app).get('/boom');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('maps unknown errors to 500 INTERNAL_ERROR', async () => {
    const res = await request(app).get('/crash');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
  });
});
