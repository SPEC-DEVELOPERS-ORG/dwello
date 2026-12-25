import type { Contact, Inquiry, InquiryStatus, ReceivedInquiry } from '../../src/modules/inquiries/inquiries.schemas.js';
import type { ReportFilters } from '../../src/modules/reports/reports.repository.js';
import type { AdminReport, CreateReportBody, ReportStatus } from '../../src/modules/reports/reports.schemas.js';
import type { PaginationQuery } from '../../src/shared/http/pagination.js';
import { store } from './fakePropertiesRepo.js';
import { state } from './fakeSupabase.js';

/** In-memory stand-ins for inquiries.repository and reports.repository. */

interface StoredInquiry {
  id: string;
  propertyId: string;
  renterId: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}
interface StoredReport {
  id: string;
  propertyId: string;
  reporterId: string;
  reason: CreateReportBody['reason'];
  details: string | null;
  status: ReportStatus;
  createdAt: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  note: string | null;
}
export const inquiries: StoredInquiry[] = [];
export const reports: StoredReport[] = [];
let seq = 0;

export const resetContact = () => {
  inquiries.length = 0;
  reports.length = 0;
  seq = 0;
};

const nextId = () => `30000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;
const time = () => new Date(Date.UTC(2026, 11, 25, 0, 0, seq)).toISOString();
const profile = (id: string) => state.profiles.find((p) => p.id === id)!;
const person = (id: string) => ({ id, fullName: profile(id).full_name });
const paged = <T>(rows: T[], { page, pageSize }: PaginationQuery) => ({
  rows: rows.slice((page - 1) * pageSize, page * pageSize),
  total: rows.length,
});
const newestFirst = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt);

const toInquiry = (i: StoredInquiry): Inquiry => {
  const { id, title, status } = store.get(i.propertyId)!;
  return { id: i.id, message: i.message, status: i.status, createdAt: i.createdAt, updatedAt: i.createdAt, property: { id, title, status } };
};
const toReceived = (i: StoredInquiry): ReceivedInquiry => {
  const { phone } = profile(i.renterId);
  const email = phone ? null : state.users.find((u) => u.id === i.renterId)!.email;
  return { ...toInquiry(i), renter: { ...person(i.renterId), phone, email } };
};
const received = (ownerId: string) =>
  inquiries.filter((i) => store.get(i.propertyId)!.ownerId === ownerId && !profile(i.renterId).deleted_at);

export const inquiriesRepo = {
  findOwnerContact: async (ownerId: string): Promise<Contact | null> => {
    const p = profile(ownerId);
    return p.deleted_at ? null : { fullName: p.full_name, phone: p.phone, isVerified: p.is_verified };
  },
  insert: async (propertyId: string, renterId: string, message: string) => {
    if (inquiries.some((i) => i.propertyId === propertyId && i.renterId === renterId && i.status !== 'closed')) return null;
    const inquiry: StoredInquiry = { id: nextId(), propertyId, renterId, message, status: 'new', createdAt: time() };
    inquiries.push(inquiry);
    return toInquiry(inquiry);
  },
  listSent: async (renterId: string, status: InquiryStatus | undefined, paging: PaginationQuery) =>
    paged(
      inquiries.filter((i) => i.renterId === renterId && (!status || i.status === status)).sort(newestFirst).map(toInquiry),
      paging,
    ),
  listReceived: async (ownerId: string, f: { propertyId?: string; status?: InquiryStatus }, paging: PaginationQuery) =>
    paged(
      received(ownerId)
        .filter((i) => (!f.status || i.status === f.status) && (!f.propertyId || i.propertyId === f.propertyId))
        .sort(newestFirst)
        .map(toReceived),
      paging,
    ),
  findReceived: async (ownerId: string, id: string) => {
    const inquiry = received(ownerId).find((i) => i.id === id);
    return inquiry ? toReceived(inquiry) : null;
  },
  updateStatus: async (id: string, status: InquiryStatus) => {
    inquiries.find((i) => i.id === id)!.status = status;
  },
};

const isOpen = (status: ReportStatus) => status === 'open' || status === 'reviewing';
const hasOther = (r: Pick<StoredReport, 'propertyId' | 'reporterId'>, exceptId?: string) =>
  reports.some((o) => o.id !== exceptId && o.propertyId === r.propertyId && o.reporterId === r.reporterId && isOpen(o.status));

const toAdminReport = (r: StoredReport): AdminReport => {
  const p = store.get(r.propertyId)!;
  return {
    id: r.id,
    reason: r.reason,
    details: r.details,
    status: r.status,
    createdAt: r.createdAt,
    property: { id: p.id, title: p.title, status: p.status, city: p.city, subCity: p.subCity, owner: p.owner },
    reporter: person(r.reporterId),
    reviewedBy: r.reviewedBy ? person(r.reviewedBy) : null,
    reviewedAt: r.reviewedAt,
    resolutionNote: r.note,
  };
};

export const reportsRepo = {
  insert: async (propertyId: string, reporterId: string, body: CreateReportBody) => {
    if (hasOther({ propertyId, reporterId })) return null;
    const report: StoredReport = {
      id: nextId(),
      propertyId,
      reporterId,
      reason: body.reason,
      details: body.details ?? null,
      status: 'open',
      createdAt: time(),
      reviewedBy: null,
      reviewedAt: null,
      note: null,
    };
    reports.push(report);
    const { id, reason, details, status, createdAt } = report;
    return { id, reason, details, status, createdAt };
  },
  list: async (f: ReportFilters, ascending: boolean, paging: PaginationQuery) => {
    const rows = reports
      .filter(
        (r) =>
          (!f.status || r.status === f.status) &&
          (!f.reason || r.reason === f.reason) &&
          (!f.propertyId || r.propertyId === f.propertyId) &&
          (!f.search || `${r.details} ${store.get(r.propertyId)!.title}`.toLowerCase().includes(f.search.toLowerCase())),
      )
      .sort((a, b) => newestFirst(a, b) * (ascending ? -1 : 1));
    return paged(rows.map(toAdminReport), paging);
  },
  findById: async (id: string) => {
    const report = reports.find((r) => r.id === id);
    return report ? toAdminReport(report) : null;
  },
  updateStatus: async (id: string, adminId: string, status: ReportStatus, note: string | null) => {
    const report = reports.find((r) => r.id === id)!;
    if (isOpen(status) && hasOther(report, id)) return false;
    Object.assign(report, { status, note, reviewedBy: adminId, reviewedAt: time() });
    return true;
  },
};
