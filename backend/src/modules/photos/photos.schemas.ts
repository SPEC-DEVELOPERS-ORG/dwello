import { z } from 'zod';
import { registry } from '../../docs/registry.js';

/** Also enforced in the database (add_property_image). */
export const MAX_PHOTOS_PER_LISTING = 10;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

const idParam = (name: string) => z.uuid().openapi({ param: { name, in: 'path' } });

export const PhotoListParamsSchema = z.object({ id: idParam('id') });
export const PhotoParamsSchema = z.object({ id: idParam('id'), photoId: idParam('photoId') });

export const ReorderPhotosBodySchema = registry.register(
  'ReorderPhotosRequest',
  z.object({
    photoIds: z
      .array(z.uuid())
      .min(1)
      .max(MAX_PHOTOS_PER_LISTING)
      .openapi({ description: 'Every photo id of the listing, in the new order. The first one becomes the cover.' }),
  }),
);

export const PhotoSchema = registry.register(
  'Photo',
  z.object({
    id: z.uuid(),
    url: z.string().openapi({ description: 'Public image URL (WebP)' }),
    position: z.number().int().openapi({ description: '0 = cover photo' }),
  }),
);

export const PhotoListResponseSchema = z.object({ data: z.array(PhotoSchema) });
const sentBackToReview = z
  .boolean()
  .openapi({ description: 'True when the listing was approved and is now hidden until an admin approves it again' });
export const PhotoAddedResponseSchema = z.object({ data: PhotoSchema, sentBackToReview });
export const PhotoDeletedResponseSchema = z.object({ data: z.array(PhotoSchema), sentBackToReview });

export type Photo = z.infer<typeof PhotoSchema>;
export type ReorderPhotosBody = z.infer<typeof ReorderPhotosBodySchema>;
