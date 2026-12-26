import express, { Router } from 'express';
import { requireAuth, requireRole } from '../../shared/auth/middleware.js';
import { userRateLimit } from '../../shared/middleware/rateLimit.js';
import { validate } from '../../shared/middleware/validate.js';
import * as controller from './photos.controller.js';
import {
  MAX_UPLOAD_BYTES,
  PhotoListParamsSchema,
  PhotoParamsSchema,
  ReorderPhotosBodySchema,
  UPLOAD_TYPES,
} from './photos.schemas.js';

const ownerOnly = [requireAuth, requireRole('owner')];

/** Mounted at /properties/:id/photos. */
export const photosRouter = Router({ mergeParams: true });

photosRouter.post(
  '/',
  ...ownerOnly, // checked before the file is read
  userRateLimit(100),
  validate({ params: PhotoListParamsSchema }),
  express.raw({ type: [...UPLOAD_TYPES], limit: MAX_UPLOAD_BYTES }),
  controller.add,
);
photosRouter.put(
  '/order',
  ...ownerOnly,
  validate({ params: PhotoListParamsSchema, body: ReorderPhotosBodySchema }),
  controller.reorder,
);
photosRouter.delete('/:photoId', ...ownerOnly, validate({ params: PhotoParamsSchema }), controller.remove);
