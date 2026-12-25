import type { RequestHandler } from 'express';
import { AppError } from '../../shared/errors/AppError.js';
import type {
  ComparePropertiesQuery,
  CreatePropertyBody,
  MyPropertiesQuery,
  SearchPropertiesQuery,
  UpdatePropertyBody,
} from './properties.schemas.js';
import * as service from './properties.service.js';

const idParam = (req: Parameters<RequestHandler>[0]) => (req.validated?.params as { id: string }).id;
const currentUser = (req: Parameters<RequestHandler>[0]) => {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
};

export const search: RequestHandler = async (req, res) => {
  res.json(await service.search(req.validated?.query as SearchPropertiesQuery));
};

export const compare: RequestHandler = async (req, res) => {
  const { ids } = req.validated?.query as ComparePropertiesQuery;
  res.json(await service.compare(ids));
};

export const getById: RequestHandler = async (req, res) => {
  res.json({ data: await service.getById(idParam(req), req.user) });
};

export const listMine: RequestHandler = async (req, res) => {
  res.json(await service.listMine(currentUser(req), req.validated?.query as MyPropertiesQuery));
};

export const create: RequestHandler = async (req, res) => {
  const property = await service.create(currentUser(req), req.validated?.body as CreatePropertyBody);
  res.status(201).location(`/api/v1/properties/${property.id}`).json({ data: property });
};

export const update: RequestHandler = async (req, res) => {
  const { property, sentBackToReview } = await service.update(
    currentUser(req),
    idParam(req),
    req.validated?.body as UpdatePropertyBody,
  );
  res.json({ data: property, sentBackToReview });
};

export const submit: RequestHandler = async (req, res) => {
  res.json({ data: await service.submit(currentUser(req), idParam(req)) });
};

export const archive: RequestHandler = async (req, res) => {
  res.json({ data: await service.archive(currentUser(req), idParam(req)) });
};

export const markRented: RequestHandler = async (req, res) => {
  res.json({ data: await service.markRented(currentUser(req), idParam(req)) });
};

export const remove: RequestHandler = async (req, res) => {
  await service.remove(currentUser(req), idParam(req));
  res.status(204).end();
};
