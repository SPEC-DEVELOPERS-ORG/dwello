import { z } from 'zod';
import { registry } from '../../docs/registry.js';
import { paginatedSchema, PaginationQuerySchema } from '../../shared/http/pagination.js';
import { PropertyStatusSchema } from '../properties/properties.schemas.js';

export const REPORT_REASONS = ['scam', 'fake_photos', 'wrong_price', 'not_available', 'duplicate', 'other'] as const;
export const REPORT_STATUSES = ['open', 'reviewing', 'resolved', 'dismissed'] as const;
export const ReportReasonSchema = z.enum(REPORT_REASONS).openapi('ReportReason');
export const ReportStatusSchema = z.enum(REPORT_STATUSES).openapi('ReportStatus', {
  description: 'open → reviewing → resolved (action taken) | dismissed (nothing wrong)',
});
export type ReportReason = z.infer<typeof ReportReasonSchema>;
export type ReportStatus = z.infer<typeof ReportStatusSchema>;

export const isFinal = (status: ReportStatus) => status === 'resolved' || status === 'dismissed';

export const IdParamsSchema = z.object({ id: z.uuid().openapi({ param: { name: 'id', in: 'path' } }) });

// ---------------------------------------------------------------------------
// Reporting a listing
// ---------------------------------------------------------------------------

export const CreateReportBodySchema = registry.register(
  'CreateReportRequest',
  z
    .object({
      reason: ReportReasonSchema,
      details: z
        .string()
        .trim()
        .min(1)
        .max(2000)
        .optional()
        .openapi({ description: 'Required when the reason is `other`', example: 'The owner asked for a deposit before any visit.' }),
    })
    .refine((v) => v.reason !== 'other' || v.details !== undefined, {
      message: 'Please describe the problem',
      path: ['details'],
    }),
);
export type CreateReportBody = z.infer<typeof CreateReportBodySchema>;

export const ReportSchema = registry.register(
  'Report',
  z.object({
    id: z.uuid(),
    reason: ReportReasonSchema,
    details: z.string().nullable(),
    status: ReportStatusSchema,
    createdAt: z.string(),
  }),
);
export const ReportResponseSchema = z.object({ data: ReportSchema });
export type Report = z.infer<typeof ReportSchema>;

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export const AdminReportsQuerySchema = PaginationQuerySchema.extend({
  search: z.string().trim().min(1).max(100).optional().openapi({ description: 'Report details or listing title' }),
  reason: ReportReasonSchema.optional(),
  status: ReportStatusSchema.optional(),
  propertyId: z.uuid().optional().openapi({ description: 'All reports about one listing' }),
  sortDirection: z.enum(['asc', 'desc']).default('desc').openapi({ description: 'By report date' }),
});
export type AdminReportsQuery = z.infer<typeof AdminReportsQuerySchema>;

const person = z.object({ id: z.uuid(), fullName: z.string() });
export const AdminReportSchema = registry.register(
  'AdminReport',
  ReportSchema.extend({
    property: z.object({
      id: z.uuid(),
      title: z.string(),
      status: PropertyStatusSchema,
      city: z.object({ id: z.number().int(), name: z.string() }),
      subCity: z.string().nullable(),
      owner: person.extend({ isVerified: z.boolean() }),
    }),
    reporter: person.nullable(),
    reviewedBy: person.nullable().openapi({ description: 'Admin of the last status change' }),
    reviewedAt: z.string().nullable(),
    resolutionNote: z.string().nullable(),
  }),
);
export const AdminReportResponseSchema = z.object({ data: AdminReportSchema });
export const AdminReportPageSchema = registry.register('AdminReportPage', paginatedSchema(AdminReportSchema));
export type AdminReport = z.infer<typeof AdminReportSchema>;

export const UpdateReportStatusBodySchema = registry.register(
  'UpdateReportStatusRequest',
  z
    .object({
      status: ReportStatusSchema,
      note: z
        .string()
        .trim()
        .min(1)
        .max(1000)
        .optional()
        .openapi({ description: 'Internal note, only with `resolved` or `dismissed`', example: 'Listing taken down.' }),
    })
    .refine((v) => v.note === undefined || isFinal(v.status), {
      message: 'A note is only allowed when the report is resolved or dismissed',
      path: ['note'],
    }),
);
export type UpdateReportStatusBody = z.infer<typeof UpdateReportStatusBodySchema>;
