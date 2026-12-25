import type { Request, RequestHandler } from 'express';
import { AppError } from '../../shared/errors/AppError.js';
import type { FavoritesQuery } from './favorites.schemas.js';
import * as service from './favorites.service.js';

const propertyId = (req: Request) => (req.validated?.params as { propertyId: string }).propertyId;
const currentUser = (req: Request) => {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
};

export const list: RequestHandler = async (req, res) => {
  res.json(await service.list(currentUser(req), req.validated?.query as FavoritesQuery));
};

export const listIds: RequestHandler = async (req, res) => {
  res.json({ data: await service.listIds(currentUser(req)) });
};

export const add: RequestHandler = async (req, res) => {
  await service.add(currentUser(req), propertyId(req));
  res.status(204).end();
};

export const remove: RequestHandler = async (req, res) => {
  await service.remove(currentUser(req), propertyId(req));
  res.status(204).end();
};
