import { bearerAuth, errorResponse, registry } from '../../docs/registry.js';
import {
  FavoriteIdsResponseSchema,
  FavoritePageSchema,
  FavoriteParamsSchema,
  FavoritesQuerySchema,
  MAX_FAVORITES,
} from './favorites.schemas.js';

const json = <T>(schema: T) => ({ content: { 'application/json': { schema } } });
const common = { tags: ['Favorites'], security: [{ [bearerAuth.name]: [] }] };
const unauthenticated = errorResponse('Not authenticated');

registry.registerPath({
  ...common,
  method: 'get',
  path: '/favorites',
  summary: 'My saved listings',
  description:
    'Last saved first. `property` is null while a listing is not public; show it as “no longer available”. ' +
    'It comes back by itself if the listing is approved again.',
  request: { query: FavoritesQuerySchema },
  responses: { 200: { description: 'One page of favorites', ...json(FavoritePageSchema) }, 401: unauthenticated },
});

registry.registerPath({
  ...common,
  method: 'get',
  path: '/favorites/ids',
  summary: 'Ids of all my saved listings',
  description: 'To show which hearts are filled in search results without loading every listing.',
  responses: { 200: { description: 'Listing ids', ...json(FavoriteIdsResponseSchema) }, 401: unauthenticated },
});

registry.registerPath({
  ...common,
  method: 'put',
  path: '/favorites/{propertyId}',
  summary: 'Save a listing',
  description: 'Saving a listing twice is fine.',
  request: { params: FavoriteParamsSchema },
  responses: {
    204: { description: 'Saved' },
    401: unauthenticated,
    404: errorResponse('Listing not found or not public'),
    409: errorResponse(`Already ${MAX_FAVORITES} saved listings`),
  },
});

registry.registerPath({
  ...common,
  method: 'delete',
  path: '/favorites/{propertyId}',
  summary: 'Unsave a listing',
  description: 'Also succeeds when the listing was not saved.',
  request: { params: FavoriteParamsSchema },
  responses: { 204: { description: 'Not saved any more' }, 401: unauthenticated },
});
