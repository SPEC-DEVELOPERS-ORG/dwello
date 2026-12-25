import { Router } from 'express';
import { requireAuth } from '../../shared/auth/middleware.js';
import { validate } from '../../shared/middleware/validate.js';
import * as controller from './favorites.controller.js';
import { FavoriteParamsSchema, FavoritesQuerySchema } from './favorites.schemas.js';

export const favoritesRouter = Router();

// Every user has their own list.
favoritesRouter.use(requireAuth);

favoritesRouter.get('/', validate({ query: FavoritesQuerySchema }), controller.list);
favoritesRouter.get('/ids', controller.listIds);
favoritesRouter.put('/:propertyId', validate({ params: FavoriteParamsSchema }), controller.add);
favoritesRouter.delete('/:propertyId', validate({ params: FavoriteParamsSchema }), controller.remove);
