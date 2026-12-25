import { z } from 'zod';
import { bearerAuth, errorResponse, registry } from '../../docs/registry.js';
import {
  ComparePropertiesQuerySchema,
  ComparePropertiesResponseSchema,
  CreatePropertyBodySchema,
  MyPropertiesQuerySchema,
  PropertyIdParamsSchema,
  PropertyPageSchema,
  PropertyResponseSchema,
  PropertySchema,
  SearchPropertiesQuerySchema,
  UpdatePropertyBodySchema,
} from './properties.schemas.js';

const json = <T>(schema: T) => ({ content: { 'application/json': { schema } } });
const secured = [{ [bearerAuth.name]: [] }];
const ownerErrors = {
  401: errorResponse('Not authenticated'),
  403: errorResponse('Not an owner, or account removed'),
  404: errorResponse('Listing not found (or not yours)'),
};
const tags = ['Properties'];

registry.registerPath({
  method: 'get',
  path: '/properties',
  tags,
  summary: 'Search approved listings',
  description: 'Public. Only approved (active) listings are returned.',
  request: { query: SearchPropertiesQuerySchema },
  responses: { 200: { description: 'One page of listings', ...json(PropertyPageSchema) }, 400: errorResponse('Invalid filters') },
});

registry.registerPath({
  method: 'get',
  path: '/properties/compare',
  tags,
  summary: 'Compare 2 to 4 listings',
  description: 'Public. Listings that are no longer available are named in `unavailableIds` instead of failing the request.',
  request: { query: ComparePropertiesQuerySchema },
  responses: {
    200: { description: 'Listings to show side by side', ...json(ComparePropertiesResponseSchema) },
    400: errorResponse('Fewer than 2, more than 4, repeated or invalid ids'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/properties/{id}',
  tags,
  summary: 'Get a listing',
  description:
    'Public for approved listings. Owners (and admins) can also see their drafts, pending, rejected, rented and archived listings by sending their token.',
  request: { params: PropertyIdParamsSchema },
  security: [{}, { [bearerAuth.name]: [] }],
  responses: { 200: { description: 'Listing', ...json(PropertyResponseSchema) }, 404: errorResponse('Not found') },
});

registry.registerPath({
  method: 'get',
  path: '/properties/mine',
  tags,
  summary: 'My listings (owner)',
  description: 'All of the owner’s listings in any status, most recently updated first. Rejected listings include `rejectionReason`.',
  security: secured,
  request: { query: MyPropertiesQuerySchema },
  responses: { 200: { description: 'One page of listings', ...json(PropertyPageSchema) }, 401: ownerErrors[401], 403: ownerErrors[403] },
});

registry.registerPath({
  method: 'post',
  path: '/properties',
  tags,
  summary: 'Create a listing (owner)',
  description: 'Created as a `draft`. Call `POST /properties/{id}/submit` to send it for admin review.',
  security: secured,
  request: { body: json(CreatePropertyBodySchema) },
  responses: {
    201: { description: 'Created', ...json(PropertyResponseSchema) },
    400: errorResponse('Validation error (e.g. unknown city)'),
    401: ownerErrors[401],
    403: ownerErrors[403],
  },
});

registry.registerPath({
  method: 'patch',
  path: '/properties/{id}',
  tags,
  summary: 'Edit my listing (owner)',
  description:
    'Changing price, deposit, location or type of an approved listing sends it back to `pending_review` ' +
    '(`sentBackToReview: true`), so it is hidden until an admin approves it again.',
  security: secured,
  request: { params: PropertyIdParamsSchema, body: json(UpdatePropertyBodySchema) },
  responses: {
    200: { description: 'Updated', ...json(z.object({ data: PropertySchema, sentBackToReview: z.boolean() })) },
    400: errorResponse('Validation error'),
    ...ownerErrors,
  },
});

const action = (path: string, summary: string, description: string, conflict: string) =>
  registry.registerPath({
    method: 'post',
    path,
    tags,
    summary,
    description,
    security: secured,
    request: { params: PropertyIdParamsSchema },
    responses: { 200: { description: 'Updated listing', ...json(PropertyResponseSchema) }, ...ownerErrors, 409: errorResponse(conflict) },
  });

action(
  '/properties/{id}/submit',
  'Submit for review (owner)',
  'draft / rejected / archived / rented → `pending_review`. An admin must approve it before it becomes public.',
  'Already pending or already approved',
);
action('/properties/{id}/archive', 'Archive (owner)', 'Hides the listing from search. Resubmit to list it again.', 'Already archived');
action(
  '/properties/{id}/mark-rented',
  'Mark as rented (owner)',
  'active → `rented` (hidden from search). Resubmit to list it again.',
  'Listing is not active',
);

registry.registerPath({
  method: 'delete',
  path: '/properties/{id}',
  tags,
  summary: 'Delete a draft (owner)',
  description: 'Only drafts can be deleted; submitted listings are kept for moderation and can be archived instead.',
  security: secured,
  request: { params: PropertyIdParamsSchema },
  responses: { 204: { description: 'Deleted' }, ...ownerErrors, 409: errorResponse('Not a draft') },
});
