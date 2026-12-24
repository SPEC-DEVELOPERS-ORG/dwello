import { bearerAuth, errorResponse, registry } from '../../docs/registry.js';
import {
  PhotoAddedResponseSchema,
  PhotoDeletedResponseSchema,
  PhotoListParamsSchema,
  PhotoListResponseSchema,
  PhotoParamsSchema,
  ReorderPhotosBodySchema,
  UPLOAD_TYPES,
} from './photos.schemas.js';

const json = <T>(schema: T) => ({ content: { 'application/json': { schema } } });
const security = [{ [bearerAuth.name]: [] }];
const tags = ['Photos'];
const ownerErrors = {
  401: errorResponse('Not authenticated'),
  403: errorResponse('Not an owner, or account removed'),
  404: errorResponse('Listing or photo not found (or not yours)'),
};
const file = { schema: { type: 'string' as const, format: 'binary' } };

registry.registerPath({
  method: 'post',
  path: '/properties/{id}/photos',
  tags,
  summary: 'Upload a photo (owner)',
  description:
    'One photo per request: send the file itself as the request body (not multipart). JPEG, PNG or WebP, max 5 MB, ' +
    'max 10 photos per listing. It is added at the end; the first photo is the cover. Photos are resized, converted ' +
    'to WebP and stripped of metadata such as GPS location. Adding a photo to an approved listing sends it back to review.',
  security,
  request: {
    params: PhotoListParamsSchema,
    body: { required: true, content: Object.fromEntries(UPLOAD_TYPES.map((type) => [type, file])) },
  },
  responses: {
    201: { description: 'Uploaded', ...json(PhotoAddedResponseSchema) },
    400: errorResponse('Not a valid image, or more than 50 megapixels'),
    ...ownerErrors,
    409: errorResponse('The listing already has 10 photos'),
    413: errorResponse('File larger than 5 MB'),
    415: errorResponse('Unsupported Content-Type'),
    503: errorResponse('Too many photos are being processed (`SERVER_BUSY`); try again in a moment'),
  },
});

registry.registerPath({
  method: 'put',
  path: '/properties/{id}/photos/order',
  tags,
  summary: 'Reorder photos / choose the cover (owner)',
  description: 'Send every photo id in the new order; the first becomes the cover. Does not trigger a new review.',
  security,
  request: { params: PhotoListParamsSchema, body: json(ReorderPhotosBodySchema) },
  responses: {
    200: { description: 'Photos in the new order', ...json(PhotoListResponseSchema) },
    400: errorResponse('Ids are missing, repeated or not from this listing'),
    ...ownerErrors,
  },
});

registry.registerPath({
  method: 'delete',
  path: '/properties/{id}/photos/{photoId}',
  tags,
  summary: 'Delete a photo (owner)',
  description:
    'If the cover is deleted, the next photo becomes the cover. Deleting a photo of an approved listing sends it back to review.',
  security,
  request: { params: PhotoParamsSchema },
  responses: { 200: { description: 'Remaining photos', ...json(PhotoDeletedResponseSchema) }, ...ownerErrors },
});
