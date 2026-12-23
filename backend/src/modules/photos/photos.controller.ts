import type { Request, RequestHandler } from 'express';
import { AppError } from '../../shared/errors/AppError.js';
import type { ReorderPhotosBody } from './photos.schemas.js';
import * as service from './photos.service.js';

const params = (req: Request) => req.validated?.params as { id: string; photoId: string };
const currentUser = (req: Request) => {
  if (!req.user) throw AppError.unauthorized();
  return req.user;
};

export const add: RequestHandler = async (req, res) => {
  // express.raw() only fills the body when the Content-Type is one of the accepted types.
  if (!Buffer.isBuffer(req.body)) {
    throw AppError.unsupportedMediaType('Send the photo file as the request body with Content-Type image/jpeg, image/png or image/webp');
  }
  const { photo, sentBackToReview } = await service.add(currentUser(req), params(req).id, req.body);
  res.status(201).json({ data: photo, sentBackToReview });
};

export const reorder: RequestHandler = async (req, res) => {
  const { photoIds } = req.validated?.body as ReorderPhotosBody;
  res.json({ data: await service.reorder(currentUser(req), params(req).id, photoIds) });
};

export const remove: RequestHandler = async (req, res) => {
  const { id, photoId } = params(req);
  const { photos, sentBackToReview } = await service.remove(currentUser(req), id, photoId);
  res.json({ data: photos, sentBackToReview });
};
