import type { z } from 'zod';
import { bearerAuth, errorResponse, registry } from '../../docs/registry.js';
import {
  AdminPropertiesQuerySchema,
  AdminPropertyPageSchema,
  AdminPropertyResponseSchema,
  AdminUserPageSchema,
  AdminUserResponseSchema,
  AdminUsersQuerySchema,
  ApprovePropertyBodySchema,
  IdParamsSchema,
  OverviewResponseSchema,
  RejectPropertyBodySchema,
  RemoveUserBodySchema,
  VerificationBodySchema,
} from './admin.schemas.js';

interface Endpoint {
  method: 'get' | 'post' | 'put';
  path: string;
  summary: string;
  description?: string;
  query?: z.ZodObject;
  body?: z.ZodType;
  response: z.ZodType;
  conflict?: string;
}

/** Every admin endpoint has the same security and error responses. */
const document = ({ method, path, summary, description, query, body, response, conflict }: Endpoint) =>
  registry.registerPath({
    method,
    path: `/admin${path}`,
    tags: ['Admin'],
    summary,
    description,
    security: [{ [bearerAuth.name]: [] }],
    request: {
      ...(path.includes('{id}') && { params: IdParamsSchema }),
      ...(query && { query }),
      ...(body && { body: { required: true, content: { 'application/json': { schema: body } } } }),
    },
    responses: {
      200: { description: 'OK', content: { 'application/json': { schema: response } } },
      ...((query || body) && { 400: errorResponse('Validation error') }),
      401: errorResponse('Not authenticated'),
      403: errorResponse('Not an admin'),
      ...(path.includes('{id}') && { 404: errorResponse('Not found') }),
      ...(conflict && { 409: errorResponse(conflict) }),
    },
  });

document({ method: 'get', path: '/overview', summary: 'Dashboard counts', response: OverviewResponseSchema });

document({
  method: 'get',
  path: '/properties',
  summary: 'Search listings in any status',
  description:
    'Use `status=pending_review` for the review queue (longest waiting first). Other lists are newest first unless `sortBy` is set.',
  query: AdminPropertiesQuerySchema,
  response: AdminPropertyPageSchema,
});
document({
  method: 'get',
  path: '/properties/{id}',
  summary: 'Get a listing with review details',
  response: AdminPropertyResponseSchema,
});
document({
  method: 'post',
  path: '/properties/{id}/approve',
  summary: 'Approve a listing',
  description: 'pending_review → `active` (public). Send the `updatedAt` of the version that was reviewed.',
  body: ApprovePropertyBodySchema,
  response: AdminPropertyResponseSchema,
  conflict: 'Not waiting for review, or changed since it was opened (`LISTING_CHANGED`)',
});
document({
  method: 'post',
  path: '/properties/{id}/reject',
  summary: 'Reject or take down a listing',
  description: 'pending_review or active → `rejected`. The owner sees the reason, can fix the listing and submit it again.',
  body: RejectPropertyBodySchema,
  response: AdminPropertyResponseSchema,
  conflict: 'Not waiting for review and not approved',
});

document({
  method: 'get',
  path: '/users',
  summary: 'Search users',
  description: 'Newest first. Removed accounts are hidden unless `account` is `removed` or `all`.',
  query: AdminUsersQuerySchema,
  response: AdminUserPageSchema,
});
document({
  method: 'get',
  path: '/users/{id}',
  summary: 'Get a user',
  description: 'For the user’s listings, call `GET /admin/properties?ownerId=…`.',
  response: AdminUserResponseSchema,
});
document({
  method: 'put',
  path: '/users/{id}/verification',
  summary: 'Verify an owner (or undo it)',
  body: VerificationBodySchema,
  response: AdminUserResponseSchema,
  conflict: 'Not an owner, or account removed',
});
document({
  method: 'post',
  path: '/users/{id}/remove',
  summary: 'Remove an account permanently',
  description:
    '**Cannot be undone.** The user is logged out and cannot log in or sign up again with the same email or phone; ' +
    'their listings are archived. Records are kept as evidence. Admin accounts cannot be removed.',
  body: RemoveUserBodySchema,
  response: AdminUserResponseSchema,
  conflict: 'Already removed',
});
