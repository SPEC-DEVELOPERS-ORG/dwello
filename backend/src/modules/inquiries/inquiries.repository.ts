import { getSupabase } from '../../config/supabase.js';
import { countOnly, PAGE_OUT_OF_RANGE, UNIQUE_VIOLATION } from '../../shared/db/count.js';
import { throwDbError } from '../../shared/db/errors.js';
import { toRange, type PaginationQuery } from '../../shared/http/pagination.js';
import type { PropertyStatus } from '../properties/properties.schemas.js';
import type { Contact, Inquiry, InquiryStatus, ReceivedInquiry } from './inquiries.schemas.js';

/** Data access for inquiries. */

const SELECT = `id, message, status, created_at, updated_at,
  property:properties!inner ( id, title, status, owner_id ),
  renter:profiles!inner ( id, full_name, phone, deleted_at )`;

interface InquiryRow {
  id: string;
  message: string;
  status: InquiryStatus;
  created_at: string;
  updated_at: string;
  property: { id: string; title: string; status: PropertyStatus; owner_id: string };
  renter: { id: string; full_name: string; phone: string | null; deleted_at: string | null };
}

const toInquiry = (row: InquiryRow): Inquiry => ({
  id: row.id,
  message: row.message,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  property: { id: row.property.id, title: row.property.title, status: row.property.status },
});

/** Adds the renter's contact details. The email is only loaded for renters without a phone. */
const toReceived = async (rows: InquiryRow[]): Promise<ReceivedInquiry[]> => {
  const withoutPhone = [...new Set(rows.filter((row) => !row.renter.phone).map((row) => row.renter.id))];
  const emails = new Map<string, string | null>();
  if (withoutPhone.length > 0) {
    const { data, error } = await getSupabase()
      .from('admin_users')
      .select('id, email')
      .in('id', withoutPhone)
      .returns<{ id: string; email: string | null }[]>();
    if (error) throwDbError(error);
    for (const user of data ?? []) emails.set(user.id, user.email);
  }
  return rows.map((row) => ({
    ...toInquiry(row),
    renter: {
      id: row.renter.id,
      fullName: row.renter.full_name,
      phone: row.renter.phone,
      email: emails.get(row.renter.id) ?? null,
    },
  }));
};

export const findOwnerContact = async (ownerId: string): Promise<Contact | null> => {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select('full_name, phone, is_verified')
    .eq('id', ownerId)
    .is('deleted_at', null)
    .maybeSingle<{ full_name: string; phone: string | null; is_verified: boolean }>();
  if (error) throwDbError(error);
  return data && { fullName: data.full_name, phone: data.phone, isVerified: data.is_verified };
};

/** Returns null when the renter already has an open inquiry about this listing. */
export const insert = async (propertyId: string, renterId: string, message: string): Promise<Inquiry | null> => {
  const { data, error } = await getSupabase()
    .from('inquiries')
    .insert({ property_id: propertyId, renter_id: renterId, message })
    .select(SELECT)
    .single<InquiryRow>();
  if (error?.code === UNIQUE_VIOLATION) return null;
  if (error) throwDbError(error);
  return toInquiry(data!);
};

export interface InquiryFilters {
  renterId?: string;
  ownerId?: string;
  propertyId?: string;
  status?: InquiryStatus;
}

const filtered = (filters: InquiryFilters, head = false) => {
  let query = getSupabase().from('inquiries').select(SELECT, { count: 'exact', head });
  if (filters.renterId) query = query.eq('renter_id', filters.renterId);
  // Owners don't see messages from removed (e.g. scam) accounts.
  if (filters.ownerId) query = query.eq('property.owner_id', filters.ownerId).is('renter.deleted_at', null);
  if (filters.propertyId) query = query.eq('property_id', filters.propertyId);
  if (filters.status) query = query.eq('status', filters.status);
  return query;
};

const listRows = async (filters: InquiryFilters, paging: PaginationQuery) => {
  const [from, to] = toRange(paging);
  const { data, error, count } = await filtered(filters)
    .order('created_at', { ascending: false })
    .order('id', { ascending: true }) // stable paging
    .range(from, to)
    .returns<InquiryRow[]>();
  if (error?.code === PAGE_OUT_OF_RANGE) return { rows: [], total: await countOnly(filtered(filters, true)) };
  if (error) throwDbError(error);
  return { rows: data ?? [], total: count ?? 0 };
};

export const listSent = async (renterId: string, status: InquiryStatus | undefined, paging: PaginationQuery) => {
  const { rows, total } = await listRows({ renterId, status }, paging);
  return { rows: rows.map(toInquiry), total };
};

export const listReceived = async (
  ownerId: string,
  filters: Pick<InquiryFilters, 'propertyId' | 'status'>,
  paging: PaginationQuery,
) => {
  const { rows, total } = await listRows({ ...filters, ownerId }, paging);
  return { rows: await toReceived(rows), total };
};

export const findReceived = async (ownerId: string, id: string): Promise<ReceivedInquiry | null> => {
  const { data, error } = await filtered({ ownerId }).eq('id', id).maybeSingle<InquiryRow>();
  if (error) throwDbError(error);
  return data ? (await toReceived([data]))[0]! : null;
};

/** Never changes a closed inquiry. */
export const updateStatus = async (id: string, status: InquiryStatus): Promise<void> => {
  const { error } = await getSupabase().from('inquiries').update({ status }).eq('id', id).neq('status', 'closed');
  if (error) throwDbError(error);
};
