import { getSupabase } from '../../config/supabase.js';
import { countOnly, escapeLike, PAGE_OUT_OF_RANGE, UNIQUE_VIOLATION } from '../../shared/db/count.js';
import { throwDbError } from '../../shared/db/errors.js';
import { toRange, type PaginationQuery } from '../../shared/http/pagination.js';
import type { PropertyStatus } from '../properties/properties.schemas.js';
import type { AdminReport, AdminReportsQuery, CreateReportBody, Report, ReportReason, ReportStatus } from './reports.schemas.js';

/** Data access for reports. */

const COLUMNS = 'id, reason, details, status, created_at';
const ADMIN_SELECT = `${COLUMNS}, reviewed_at, resolution_note,
  property:properties!inner (
    id, title, status, sub_city,
    city:cities ( id, name ),
    owner:profiles!properties_owner_id_fkey ( id, full_name, is_verified )
  ),
  reporter:profiles!reports_reporter_id_fkey ( id, full_name ),
  reviewer:profiles!reports_reviewed_by_fkey ( id, full_name )`;

interface ReportRow {
  id: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  created_at: string;
}
interface PersonRow {
  id: string;
  full_name: string;
}
interface AdminReportRow extends ReportRow {
  reviewed_at: string | null;
  resolution_note: string | null;
  property: {
    id: string;
    title: string;
    status: PropertyStatus;
    sub_city: string | null;
    city: { id: number; name: string };
    owner: PersonRow & { is_verified: boolean };
  };
  reporter: PersonRow | null;
  reviewer: PersonRow | null;
}

const toPerson = (row: PersonRow) => ({ id: row.id, fullName: row.full_name });

const toReport = (row: ReportRow): Report => ({
  id: row.id,
  reason: row.reason,
  details: row.details,
  status: row.status,
  createdAt: row.created_at,
});

const toAdminReport = (row: AdminReportRow): AdminReport => ({
  ...toReport(row),
  property: {
    id: row.property.id,
    title: row.property.title,
    status: row.property.status,
    city: { id: row.property.city.id, name: row.property.city.name },
    subCity: row.property.sub_city,
    owner: { ...toPerson(row.property.owner), isVerified: row.property.owner.is_verified },
  },
  reporter: row.reporter && toPerson(row.reporter),
  reviewedBy: row.reviewer && toPerson(row.reviewer),
  reviewedAt: row.reviewed_at,
  resolutionNote: row.resolution_note,
});

/** Returns null when the user already has an open report about this listing. */
export const insert = async (propertyId: string, reporterId: string, body: CreateReportBody): Promise<Report | null> => {
  const { data, error } = await getSupabase()
    .from('reports')
    .insert({ property_id: propertyId, reporter_id: reporterId, reason: body.reason, details: body.details ?? null })
    .select(COLUMNS)
    .single<ReportRow>();
  if (error?.code === UNIQUE_VIOLATION) return null;
  if (error) throwDbError(error);
  return toReport(data!);
};

export type ReportFilters = Pick<AdminReportsQuery, 'search' | 'reason' | 'status' | 'propertyId'>;

const filtered = (filters: ReportFilters, head = false) => {
  let query = getSupabase()
    .from('reports')
    .select(head ? 'id' : ADMIN_SELECT, { count: 'exact', head });
  if (filters.reason) query = query.eq('reason', filters.reason);
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.propertyId) query = query.eq('property_id', filters.propertyId);
  if (filters.search) query = query.ilike('report_search_text', `%${escapeLike(filters.search)}%`);
  return query;
};

export const list = async (
  filters: ReportFilters,
  ascending: boolean,
  paging: PaginationQuery,
): Promise<{ rows: AdminReport[]; total: number }> => {
  const [from, to] = toRange(paging);
  const { data, error, count } = await filtered(filters)
    .order('created_at', { ascending })
    .order('id', { ascending: true }) // stable paging
    .range(from, to)
    .returns<AdminReportRow[]>();
  if (error?.code === PAGE_OUT_OF_RANGE) return { rows: [], total: await countOnly(filtered(filters, true)) };
  if (error) throwDbError(error);
  return { rows: (data ?? []).map(toAdminReport), total: count ?? 0 };
};

export const findById = async (id: string): Promise<AdminReport | null> => {
  const { data, error } = await getSupabase()
    .from('reports')
    .select(ADMIN_SELECT)
    .eq('id', id)
    .maybeSingle<AdminReportRow>();
  if (error) throwDbError(error);
  return data && toAdminReport(data);
};

/** Returns false when reopening would give the reporter two open reports about the same listing. */
export const updateStatus = async (
  id: string,
  adminId: string,
  status: ReportStatus,
  note: string | null,
): Promise<boolean> => {
  const { error } = await getSupabase()
    .from('reports')
    .update({ status, resolution_note: note, reviewed_by: adminId, reviewed_at: new Date().toISOString() })
    .eq('id', id);
  if (error?.code === UNIQUE_VIOLATION) return false;
  if (error) throwDbError(error);
  return true;
};
