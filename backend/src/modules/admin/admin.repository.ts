import { getSupabase } from '../../config/supabase.js';
import { countOnly, escapeLike, PAGE_OUT_OF_RANGE } from '../../shared/db/count.js';
import { throwDbError } from '../../shared/db/errors.js';
import { toRange, type PaginationQuery } from '../../shared/http/pagination.js';
import { SELECT, toProperty, type PropertyRow } from '../properties/properties.repository.js';
import type { AdminPropertiesQuery, AdminProperty, AdminUser, AdminUsersQuery, Overview } from './admin.schemas.js';

/** Data access for the admin module. */

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

export const getOverview = async (): Promise<Overview> => {
  const count = (table: string) => getSupabase().from(table).select('id', { count: 'exact', head: true });
  const [pendingPropertyCount, activePropertyCount, userCount, openReportCount] = await Promise.all([
    countOnly(count('properties').eq('status', 'pending_review')),
    countOnly(count('properties').eq('status', 'active')),
    countOnly(count('profiles').is('deleted_at', null)),
    countOnly(count('reports').eq('status', 'open')),
  ]);
  return { pendingPropertyCount, activePropertyCount, userCount, openReportCount };
};

// ---------------------------------------------------------------------------
// Listings
// ---------------------------------------------------------------------------

const ADMIN_SELECT = `${SELECT}, submitted_at, reviewed_at,
  reviewer:profiles!properties_reviewed_by_fkey ( id, full_name )`;

interface AdminPropertyRow extends PropertyRow {
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewer: { id: string; full_name: string } | null;
}

const toAdminProperty = (row: AdminPropertyRow): AdminProperty => ({
  ...toProperty(row),
  submittedAt: row.submitted_at,
  reviewedAt: row.reviewed_at,
  reviewedBy: row.reviewer && { id: row.reviewer.id, fullName: row.reviewer.full_name },
});

export type PropertyFilters = Pick<AdminPropertiesQuery, 'search' | 'status' | 'propertyType' | 'cityId' | 'ownerId'>;
export interface PropertyOrder {
  by: NonNullable<AdminPropertiesQuery['sortBy']>;
  ascending: boolean;
}

const SORT_COLUMN: Record<PropertyOrder['by'], string> = {
  submittedAt: 'submitted_at',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  monthlyRent: 'monthly_rent',
};

const filteredProperties = (filters: PropertyFilters, head = false) => {
  let query = getSupabase()
    .from('properties')
    .select(head ? 'id' : ADMIN_SELECT, { count: 'exact', head });
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.propertyType) query = query.eq('property_type', filters.propertyType);
  if (filters.cityId) query = query.eq('city_id', filters.cityId);
  if (filters.ownerId) query = query.eq('owner_id', filters.ownerId);
  if (filters.search) query = query.ilike('admin_search_text', `%${escapeLike(filters.search)}%`);
  return query;
};

export const listProperties = async (
  filters: PropertyFilters,
  order: PropertyOrder,
  paging: PaginationQuery,
): Promise<{ rows: AdminProperty[]; total: number }> => {
  const [from, to] = toRange(paging);
  const { data, error, count } = await filteredProperties(filters)
    .order(SORT_COLUMN[order.by], { ascending: order.ascending, nullsFirst: false })
    .order('id', { ascending: true }) // stable paging
    .range(from, to)
    .returns<AdminPropertyRow[]>();

  if (error?.code === PAGE_OUT_OF_RANGE) return { rows: [], total: await countOnly(filteredProperties(filters, true)) };
  if (error) throwDbError(error);
  return { rows: (data ?? []).map(toAdminProperty), total: count ?? 0 };
};

export const findProperty = async (id: string): Promise<AdminProperty | null> => {
  const { data, error } = await getSupabase()
    .from('properties')
    .select(ADMIN_SELECT)
    .eq('id', id)
    .maybeSingle<AdminPropertyRow>();
  if (error) throwDbError(error);
  return data && toAdminProperty(data);
};

/** Approves only the exact version the admin saw. Returns null if the listing changed meanwhile. */
export const approveProperty = async (id: string, adminId: string, updatedAt: string): Promise<AdminProperty | null> => {
  const now = new Date().toISOString();
  const { data, error } = await getSupabase()
    .from('properties')
    .update({ status: 'active', rejection_reason: null, reviewed_by: adminId, reviewed_at: now, published_at: now })
    .eq('id', id)
    .eq('status', 'pending_review')
    .eq('updated_at', updatedAt)
    .select(ADMIN_SELECT)
    .maybeSingle<AdminPropertyRow>();
  if (error) throwDbError(error);
  return data && toAdminProperty(data);
};

/** Returns null if the listing is no longer pending or active. */
export const rejectProperty = async (id: string, adminId: string, reason: string): Promise<AdminProperty | null> => {
  const { data, error } = await getSupabase()
    .from('properties')
    .update({
      status: 'rejected',
      rejection_reason: reason,
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', id)
    .in('status', ['pending_review', 'active'])
    .select(ADMIN_SELECT)
    .maybeSingle<AdminPropertyRow>();
  if (error) throwDbError(error);
  return data && toAdminProperty(data);
};

// ---------------------------------------------------------------------------
// Users (reads use the admin_users view, which adds the email from Supabase Auth)
// ---------------------------------------------------------------------------

const USER_COLUMNS =
  'id, email, full_name, phone, role, is_verified, verified_at, deleted_at, deletion_reason, created_at';

interface AdminUserRow {
  id: string;
  email: string | null;
  full_name: string;
  phone: string | null;
  role: AdminUser['role'];
  is_verified: boolean;
  verified_at: string | null;
  deleted_at: string | null;
  deletion_reason: string | null;
  created_at: string;
}

const toAdminUser = (row: AdminUserRow): AdminUser => ({
  id: row.id,
  email: row.email,
  fullName: row.full_name,
  phone: row.phone,
  role: row.role,
  isVerified: row.is_verified,
  verifiedAt: row.verified_at,
  removedAt: row.deleted_at,
  removalReason: row.deletion_reason,
  createdAt: row.created_at,
});

export type UserFilters = Pick<AdminUsersQuery, 'search' | 'role' | 'verification' | 'account'>;

const filteredUsers = (filters: UserFilters, head = false) => {
  let query = getSupabase()
    .from('admin_users')
    .select(head ? 'id' : USER_COLUMNS, { count: 'exact', head });
  if (filters.role) query = query.eq('role', filters.role);
  // Only owners can be verified, so both values mean "owners who are (not) verified".
  if (filters.verification) query = query.eq('role', 'owner').eq('is_verified', filters.verification === 'verified');
  if (filters.account === 'active') query = query.is('deleted_at', null);
  if (filters.account === 'removed') query = query.not('deleted_at', 'is', null);
  if (filters.search) {
    // Phones are stored as +251911223344; also find them by 0911223344.
    const text = /^0[0-9]+$/.test(filters.search) ? filters.search.slice(1) : filters.search;
    query = query.ilike('search_text', `%${escapeLike(text)}%`);
  }
  return query;
};

export const listUsers = async (
  filters: UserFilters,
  paging: PaginationQuery,
): Promise<{ rows: AdminUser[]; total: number }> => {
  const [from, to] = toRange(paging);
  const { data, error, count } = await filteredUsers(filters)
    .order('created_at', { ascending: false })
    .order('id', { ascending: true })
    .range(from, to)
    .returns<AdminUserRow[]>();

  if (error?.code === PAGE_OUT_OF_RANGE) return { rows: [], total: await countOnly(filteredUsers(filters, true)) };
  if (error) throwDbError(error);
  return { rows: (data ?? []).map(toAdminUser), total: count ?? 0 };
};

export const findUser = async (id: string): Promise<AdminUser | null> => {
  const { data, error } = await getSupabase()
    .from('admin_users')
    .select(USER_COLUMNS)
    .eq('id', id)
    .maybeSingle<AdminUserRow>();
  if (error) throwDbError(error);
  return data && toAdminUser(data);
};

export const setVerification = async (id: string, adminId: string, isVerified: boolean): Promise<void> => {
  const { error } = await getSupabase()
    .from('profiles')
    .update({
      is_verified: isVerified,
      verified_at: isVerified ? new Date().toISOString() : null,
      verified_by: isVerified ? adminId : null,
    })
    .eq('id', id)
    .is('deleted_at', null);
  if (error) throwDbError(error);
};

/** Permanent (enforced by a database trigger, which also archives the user's listings). */
export const markRemoved = async (id: string, adminId: string, reason: string): Promise<void> => {
  const { error } = await getSupabase()
    .from('profiles')
    .update({ deleted_at: new Date().toISOString(), deletion_reason: reason, deleted_by: adminId })
    .eq('id', id)
    .neq('role', 'admin')
    .is('deleted_at', null);
  if (error) throwDbError(error);
};

/** Blocks login and token refresh in Supabase Auth (100 years). */
export const banLogin = async (id: string): Promise<void> => {
  const { error } = await getSupabase().auth.admin.updateUserById(id, { ban_duration: '876000h' });
  if (error) throw error;
};
