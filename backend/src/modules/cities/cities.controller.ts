import type { RequestHandler } from 'express';
import { listActiveCities } from './cities.repository.js';

export const listCities: RequestHandler = async (_req, res) => {
  res.json({ data: await listActiveCities() });
};
