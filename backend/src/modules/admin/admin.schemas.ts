import { z } from 'zod';
import { registry } from '../../docs/registry.js';
import { paginatedSchema, PaginationQuerySchema } from '../../shared/http/pagination.js';
import { PropertySchema, PropertyStatusSchema, PropertyTypeSchema } from '../properties/properties.schemas.js';

export const IdParamsSchema = z.object({ id: z.uuid().openapi({ param: { name: 'id', in: 'path' } }) });

const search = z.string().trim().min(1).max(100).optional();
const reason = z.string().trim().min(3).max(1000);

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

export const OverviewSchema = registry.register(
  'AdminOverview',
  z.object({
    pendingPropertyCount: z.number().int(),
    activePropertyCount: z.number().int(),
    userCount: z.number().int().openapi({ description: 'Without removed accounts' }),
    openReportCount: z.number().int(),
  }),
);
export const OverviewResponseSchema = z.object({ data: OverviewSchema });
export type Overview = z.infer<typeof OverviewSchema>;

// ---------------------------------------------------------------------------
// Listings
// ---------------------------------------------------------------------------

export const PROPERTY_SORT_FIELDS = ['submittedAt', 'createdAt', 'updatedAt', 'monthlyRent'] as const;

export const AdminPropertiesQuerySchema = PaginationQuerySchema.extend({
  search: search.openapi({ description: 'Title, sub-city, area, city or owner name' }),
  status: PropertyStatusSchema.optional(),
  propertyType: PropertyTypeSchema.optional(),
  cityId: z.coerce.number().int().positive().optional(),
  ownerId: z.uuid().optional().openapi({ description: 'All listings of one user' }),
  sortBy: z.enum(PROPERTY_SORT_FIELDS).optional(),
  sortDirection: z.enum(['asc', 'desc']).optional(),
});
export type AdminPropertiesQuery = z.infer<typeof AdminPropertiesQuerySchema>;

export const AdminPropertySchema = registry.register(
  'AdminProperty',
  PropertySchema.extend({
    submittedAt: z.string().nullable().openapi({ description: 'Last time the listing was sent to review' }),
    reviewedAt: z.string().nullable(),
    reviewedBy: z.object({ id: z.uuid(), fullName: z.string() }).nullable().openapi({ description: 'Admin of the last decision' }),
  }),
);
export const AdminPropertyResponseSchema = z.object({ data: AdminPropertySchema });
export const AdminPropertyPageSchema = registry.register('AdminPropertyPage', paginatedSchema(AdminPropertySchema));
export type AdminProperty = z.infer<typeof AdminPropertySchema>;

export const ApprovePropertyBodySchema = registry.register(
  'ApprovePropertyRequest',
  z.object({
    updatedAt: z.iso.datetime({ offset: true }).openapi({
      description:
        'The `updatedAt` of the listing as the admin saw it. If the owner changed the listing since then, ' +
        'the request fails with 409 LISTING_CHANGED and nothing is approved.',
    }),
  }),
);
export const RejectPropertyBodySchema = registry.register(
  'RejectPropertyRequest',
  z.object({ reason: reason.openapi({ example: 'The photos do not match the described location.' }) }),
);
export type ApprovePropertyBody = z.infer<typeof ApprovePropertyBodySchema>;
export type RejectPropertyBody = z.infer<typeof RejectPropertyBodySchema>;

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export const USER_ROLES = ['renter', 'owner', 'admin'] as const;

export const AdminUsersQuerySchema = PaginationQuerySchema.extend({
  search: search.openapi({ description: 'Name, email or phone' }),
  role: z.enum(USER_ROLES).optional(),
  verification: z.enum(['verified', 'unverified']).optional().openapi({ description: 'Owners only' }),
  account: z.enum(['active', 'removed', 'all']).default('active'),
});
export type AdminUsersQuery = z.infer<typeof AdminUsersQuerySchema>;

export const AdminUserSchema = registry.register(
  'AdminUser',
  z.object({
    id: z.uuid(),
    email: z.string().nullable(),
    fullName: z.string(),
    phone: z.string().nullable(),
    role: z.enum(USER_ROLES),
    isVerified: z.boolean(),
    verifiedAt: z.string().nullable(),
    removedAt: z.string().nullable().openapi({ description: 'Set when the account was removed' }),
    removalReason: z.string().nullable(),
    createdAt: z.string(),
  }),
);
export const AdminUserResponseSchema = z.object({ data: AdminUserSchema });
export const AdminUserPageSchema = registry.register('AdminUserPage', paginatedSchema(AdminUserSchema));
export type AdminUser = z.infer<typeof AdminUserSchema>;

export const VerificationBodySchema = registry.register('OwnerVerificationRequest', z.object({ isVerified: z.boolean() }));
export const RemoveUserBodySchema = registry.register(
  'RemoveUserRequest',
  z.object({ reason: reason.openapi({ example: 'Repeated scam listings.' }) }),
);
export type VerificationBody = z.infer<typeof VerificationBodySchema>;
export type RemoveUserBody = z.infer<typeof RemoveUserBodySchema>;
