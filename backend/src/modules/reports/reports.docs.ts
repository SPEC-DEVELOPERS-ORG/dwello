import { bearerAuth, errorResponse, registry } from '../../docs/registry.js';
import {
  AdminReportPageSchema,
  AdminReportResponseSchema,
  AdminReportsQuerySchema,
  CreateReportBodySchema,
  IdParamsSchema,
  ReportResponseSchema,
  UpdateReportStatusBodySchema,
} from './reports.schemas.js';

const json = <T>(schema: T) => ({ content: { 'application/json': { schema } } });
const security = [{ [bearerAuth.name]: [] }];
const adminErrors = { 401: errorResponse('Not authenticated'), 403: errorResponse('Not an admin') };

registry.registerPath({
  method: 'post',
  path: '/properties/{id}/reports',
  tags: ['Reports'],
  summary: 'Report a suspicious listing',
  description:
    'Any logged-in user except the listing’s owner. Also works for listings that were public before and are now hidden. ' +
    'One open report per user and listing, max 20 per hour. The owner is not told who reported.',
  security,
  request: { params: IdParamsSchema, body: json(CreateReportBodySchema) },
  responses: {
    201: { description: 'Reported', ...json(ReportResponseSchema) },
    400: errorResponse('Validation error'),
    401: errorResponse('Not authenticated'),
    403: errorResponse('Your own listing'),
    404: errorResponse('Listing not found or never public'),
    409: errorResponse('You already have an open report about this listing'),
    429: errorResponse('Too many requests'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/admin/reports',
  tags: ['Admin'],
  summary: 'Search reports',
  description: 'Newest first. Use `?status=open` for the report queue.',
  security,
  request: { query: AdminReportsQuerySchema },
  responses: {
    200: { description: 'One page of reports', ...json(AdminReportPageSchema) },
    400: errorResponse('Invalid filters'),
    ...adminErrors,
  },
});

registry.registerPath({
  method: 'get',
  path: '/admin/reports/{id}',
  tags: ['Admin'],
  summary: 'Get a report',
  security,
  request: { params: IdParamsSchema },
  responses: { 200: { description: 'Report', ...json(AdminReportResponseSchema) }, ...adminErrors, 404: errorResponse('Not found') },
});

registry.registerPath({
  method: 'patch',
  path: '/admin/reports/{id}/status',
  tags: ['Admin'],
  summary: 'Change the status of a report',
  description:
    'Any status can be set, so a mistake can be corrected. This does not change the listing: take it down with ' +
    '`POST /admin/properties/{id}/reject`, or remove the owner with `POST /admin/users/{id}/remove`.',
  security,
  request: { params: IdParamsSchema, body: json(UpdateReportStatusBodySchema) },
  responses: {
    200: { description: 'Updated', ...json(AdminReportResponseSchema) },
    400: errorResponse('Validation error'),
    ...adminErrors,
    404: errorResponse('Not found'),
    409: errorResponse('The reporter already has a newer open report about this listing'),
  },
});
