import { z } from 'zod';
import { registry } from '../../docs/registry.js';
import { paginatedSchema, PaginationQuerySchema } from '../../shared/http/pagination.js';
import { PropertySchema } from '../properties/properties.schemas.js';

export const MAX_FAVORITES = 100;

export const FavoriteParamsSchema = z.object({
  propertyId: z.uuid().openapi({ param: { name: 'propertyId', in: 'path' } }),
});
export const FavoritesQuerySchema = PaginationQuerySchema;
export type FavoritesQuery = z.infer<typeof FavoritesQuerySchema>;

export const FavoriteSchema = registry.register(
  'Favorite',
  z.object({
    propertyId: z.uuid(),
    savedAt: z.string(),
    property: PropertySchema.nullable().openapi({
      description: 'null while the listing is not public (rented, archived, back in review, …)',
    }),
  }),
);
export const FavoritePageSchema = registry.register('FavoritePage', paginatedSchema(FavoriteSchema));
export const FavoriteIdsResponseSchema = z.object({ data: z.array(z.uuid()) });
export type Favorite = z.infer<typeof FavoriteSchema>;
