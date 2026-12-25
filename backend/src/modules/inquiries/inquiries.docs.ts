import { bearerAuth, errorResponse, registry } from '../../docs/registry.js';
import {
  ContactResponseSchema,
  CreateInquiryBodySchema,
  IdParamsSchema,
  InquiryPageSchema,
  InquiryResponseSchema,
  ReceivedInquiriesQuerySchema,
  ReceivedInquiryPageSchema,
  ReceivedInquiryResponseSchema,
  SentInquiriesQuerySchema,
  UpdateInquiryStatusBodySchema,
} from './inquiries.schemas.js';

const json = <T>(schema: T) => ({ content: { 'application/json': { schema } } });
const security = [{ [bearerAuth.name]: [] }];
const tags = ['Inquiries'];
const unauthenticated = errorResponse('Not authenticated');

registry.registerPath({
  method: 'get',
  path: '/properties/{id}/contact',
  tags,
  summary: 'Get the owner’s phone number',
  description: 'Any logged-in user, approved listings only. Max 30 requests per hour per user.',
  security,
  request: { params: IdParamsSchema },
  responses: {
    200: { description: 'Owner contact', ...json(ContactResponseSchema) },
    401: unauthenticated,
    404: errorResponse('Listing not found or not approved'),
    429: errorResponse('Too many requests'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/properties/{id}/inquiries',
  tags,
  summary: 'Contact the owner (renter)',
  description:
    'Approved listings only, one open inquiry per listing, max 20 per hour. **The owner sees the renter’s name and ' +
    'phone number (or email, if the renter has no phone)** so they can answer; tell the renter before sending.',
  security,
  request: { params: IdParamsSchema, body: json(CreateInquiryBodySchema) },
  responses: {
    201: { description: 'Sent', ...json(InquiryResponseSchema) },
    400: errorResponse('Validation error'),
    401: unauthenticated,
    403: errorResponse('Not a renter'),
    404: errorResponse('Listing not found or not approved'),
    409: errorResponse('There is already an open inquiry about this listing'),
    429: errorResponse('Too many requests'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/inquiries/sent',
  tags,
  summary: 'My inquiries (renter)',
  description: 'Newest first.',
  security,
  request: { query: SentInquiriesQuerySchema },
  responses: {
    200: { description: 'One page of inquiries', ...json(InquiryPageSchema) },
    401: unauthenticated,
    403: errorResponse('Not a renter'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/inquiries/received',
  tags,
  summary: 'Inquiries about my listings (owner)',
  description: 'Newest first. Use `?status=new` for unread ones. Messages from removed accounts are hidden.',
  security,
  request: { query: ReceivedInquiriesQuerySchema },
  responses: {
    200: { description: 'One page of inquiries', ...json(ReceivedInquiryPageSchema) },
    401: unauthenticated,
    403: errorResponse('Not an owner'),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/inquiries/{id}/status',
  tags,
  summary: 'Mark an inquiry as read or closed (owner)',
  description: 'After it is closed, the renter can send a new inquiry about the listing.',
  security,
  request: { params: IdParamsSchema, body: json(UpdateInquiryStatusBodySchema) },
  responses: {
    200: { description: 'Updated', ...json(ReceivedInquiryResponseSchema) },
    400: errorResponse('Validation error'),
    401: unauthenticated,
    403: errorResponse('Not an owner'),
    404: errorResponse('Inquiry not found (or not about your listing)'),
    409: errorResponse('Already closed'),
  },
});
