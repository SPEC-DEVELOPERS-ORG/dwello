import { Router } from 'express';
import { optionalAuth, requireAuth, requireRole } from '../../shared/auth/middleware.js';
import { userRateLimit } from '../../shared/middleware/rateLimit.js';
import { validate } from '../../shared/middleware/validate.js';
import * as controller from './properties.controller.js';
import {
  ComparePropertiesQuerySchema,
  CreatePropertyBodySchema,
  MyPropertiesQuerySchema,
  PropertyIdParamsSchema,
  SearchPropertiesQuerySchema,
  UpdatePropertyBodySchema,
} from './properties.schemas.js';

const ownerOnly = [requireAuth, requireRole('owner')];
const byId = validate({ params: PropertyIdParamsSchema });

export const propertiesRouter = Router();

// Public
propertiesRouter.get('/', validate({ query: SearchPropertiesQuerySchema }), controller.search);
propertiesRouter.get('/compare', validate({ query: ComparePropertiesQuerySchema }), controller.compare);

// Owner (registered before '/:id' so 'mine' isn't treated as an id)
propertiesRouter.get('/mine', ...ownerOnly, validate({ query: MyPropertiesQuerySchema }), controller.listMine);
propertiesRouter.post(
  '/',
  ...ownerOnly,
  userRateLimit(30),
  validate({ body: CreatePropertyBodySchema }),
  controller.create,
);
propertiesRouter.patch(
  '/:id',
  ...ownerOnly,
  validate({ params: PropertyIdParamsSchema, body: UpdatePropertyBodySchema }),
  controller.update,
);
propertiesRouter.post('/:id/submit', ...ownerOnly, byId, controller.submit);
propertiesRouter.post('/:id/archive', ...ownerOnly, byId, controller.archive);
propertiesRouter.post('/:id/mark-rented', ...ownerOnly, byId, controller.markRented);
propertiesRouter.delete('/:id', ...ownerOnly, byId, controller.remove);

// Public (owners/admins also see their unpublished listings)
propertiesRouter.get('/:id', optionalAuth, byId, controller.getById);
