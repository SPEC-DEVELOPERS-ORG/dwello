import { ApiError } from '../../lib/api/api-errors.ts';
import type {
  AdminReport,
  PaginatedResponse,
  ReportListParams,
  ReportReason,
  ReportStatus,
  ReportsOverviewCounts,
} from '../../types/admin.ts';

const properties = [
  {
    id: 'd1000000-0000-4000-8000-000000000001',
    title: 'Modern two-bedroom apartment near Bole Medhanialem',
    status: 'active',
    city: { id: 1, name: 'Addis Ababa' },
    subCity: 'Bole',
    owner: { id: 'd2000000-0000-4000-8000-000000000001', fullName: 'Marta Alemu', isVerified: true },
  },
  {
    id: 'd1000000-0000-4000-8000-000000000002',
    title: 'Light-filled villa with a private garden',
    status: 'active',
    city: { id: 1, name: 'Addis Ababa' },
    subCity: 'Summit',
    owner: { id: 'd2000000-0000-4000-8000-000000000002', fullName: 'Daniel Tesfaye', isVerified: false },
  },
  {
    id: 'd1000000-0000-4000-8000-000000000003',
    title: 'Quiet two-bedroom near the botanical gardens',
    status: 'rented',
    city: { id: 1, name: 'Addis Ababa' },
    subCity: 'Yeka',
    owner: { id: 'd2000000-0000-4000-8000-000000000003', fullName: 'Yared Bekele', isVerified: true },
  },
  {
    id: 'd1000000-0000-4000-8000-000000000004',
    title: 'Hawassa lakeside condominium',
    status: 'archived',
    city: { id: 4, name: 'Hawassa' },
    subCity: 'Lake Side',
    owner: { id: 'd2000000-0000-4000-8000-000000000004', fullName: 'Liya Assefa', isVerified: false },
  },
  {
    id: 'd1000000-0000-4000-8000-000000000005',
    title: 'Restored family house in Adama',
    status: 'active',
    city: { id: 2, name: 'Adama' },
    subCity: 'Central',
    owner: { id: 'd2000000-0000-4000-8000-000000000005', fullName: 'Marta Alemu', isVerified: true },
  },
  {
    id: 'd1000000-0000-4000-8000-000000000006',
    title: 'Compact studio close to Piazza',
    status: 'rejected',
    city: { id: 1, name: 'Addis Ababa' },
    subCity: 'Piazza',
    owner: { id: 'd2000000-0000-4000-8000-000000000006', fullName: 'Daniel Tesfaye', isVerified: false },
  },
] satisfies Array<AdminReport['property']>;

const samples: Array<{
  reason: ReportReason;
  status: ReportStatus;
  property: number;
  reporter: number | null;
  details: string | null;
}> = [
  { reason: 'scam', status: 'open', property: 0, reporter: 0, details: 'The owner requested a deposit before arranging a viewing.' },
  { reason: 'fake_photos', status: 'open', property: 1, reporter: 1, details: 'The interior photographs appear to show a different property.' },
  { reason: 'wrong_price', status: 'reviewing', property: 2, reporter: 2, details: 'The listed monthly price differs from the amount quoted by the owner.' },
  { reason: 'not_available', status: 'resolved', property: 3, reporter: 3, details: 'The listing remained available after the property was rented.' },
  { reason: 'duplicate', status: 'dismissed', property: 4, reporter: 4, details: 'This appears similar to another listing, but has a different address.' },
  { reason: 'other', status: 'open', property: 5, reporter: 5, details: 'The description contains information that does not match the listing.' },
  { reason: 'scam', status: 'reviewing', property: 1, reporter: null, details: null },
  { reason: 'fake_photos', status: 'resolved', property: 0, reporter: 6, details: 'Several photos appear to have been copied from another listing.' },
  { reason: 'wrong_price', status: 'open', property: 4, reporter: 0, details: 'The advertised rent changed after contacting the owner.' },
  { reason: 'not_available', status: 'dismissed', property: 2, reporter: 1, details: 'I could not reach the owner to confirm availability.' },
  { reason: 'duplicate', status: 'open', property: 3, reporter: 2, details: null },
  { reason: 'other', status: 'reviewing', property: 5, reporter: 3, details: 'The listing may be using an inaccurate location.' },
  { reason: 'scam', status: 'resolved', property: 4, reporter: 4, details: 'The owner requested payment outside the platform.' },
  { reason: 'fake_photos', status: 'dismissed', property: 2, reporter: 5, details: 'The photos could not be verified from this report alone.' },
  { reason: 'wrong_price', status: 'open', property: 1, reporter: 6, details: 'The monthly rent in the listing does not match the displayed details.' },
  { reason: 'not_available', status: 'reviewing', property: 0, reporter: 0, details: 'The owner confirmed the unit was no longer available.' },
  { reason: 'duplicate', status: 'resolved', property: 5, reporter: 1, details: 'The same property appears in two active listings.' },
  { reason: 'other', status: 'open', property: 3, reporter: 2, details: null },
  { reason: 'scam', status: 'dismissed', property: 2, reporter: 3, details: 'The report did not include enough information to verify a scam.' },
  { reason: 'fake_photos', status: 'reviewing', property: 4, reporter: 4, details: 'The listed exterior does not seem to match the location.' },
  { reason: 'wrong_price', status: 'resolved', property: 5, reporter: 5, details: 'The price shown in the listing was incorrect.' },
  { reason: 'not_available', status: 'open', property: 1, reporter: 6, details: 'The property was marked available but is currently occupied.' },
  { reason: 'duplicate', status: 'dismissed', property: 0, reporter: null, details: 'Potential duplicate report; the listing information differs.' },
  { reason: 'other', status: 'resolved', property: 3, reporter: 0, details: 'The report described misleading property information.' },
  { reason: 'scam', status: 'open', property: 5, reporter: 1, details: 'A request for an advance payment was made before a viewing.' },
  { reason: 'fake_photos', status: 'reviewing', property: 2, reporter: 2, details: null },
  { reason: 'wrong_price', status: 'dismissed', property: 4, reporter: 3, details: 'The difference appears to be a misunderstanding about the deposit.' },
  { reason: 'not_available', status: 'resolved', property: 0, reporter: 4, details: 'The owner confirmed the listing was no longer available.' },
  { reason: 'duplicate', status: 'open', property: 3, reporter: 5, details: 'This property may have been posted more than once.' },
  { reason: 'other', status: 'reviewing', property: 1, reporter: 6, details: 'The listing details need review for accuracy.' },
];

const reporters = [
  'Sara Renter',
  'Helina Kebede',
  'Samuel Bekele',
  'Rahel Worku',
  'Henok Abebe',
  'Tigist Hailu',
  'Bethlehem Solomon',
];

const reports: AdminReport[] = samples.map((sample, index) => {
  const day = 24 - Math.floor(index / 3);
  const hour = 8 + ((index * 3) % 12);
  const reviewed = sample.status !== 'open';
  return {
    id: `a1000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    reason: sample.reason,
    details: sample.details,
    status: sample.status,
    createdAt: `2026-12-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:20:00.000Z`,
    property: properties[sample.property],
    reporter: sample.reporter === null
      ? null
      : {
          id: `b1000000-0000-4000-8000-${String(sample.reporter + 1).padStart(12, '0')}`,
          fullName: reporters[sample.reporter],
        },
    reviewedBy: reviewed
      ? { id: 'c1000000-0000-4000-8000-000000000001', fullName: 'Meron Admin' }
      : null,
    reviewedAt: reviewed ? `2026-12-${String(day).padStart(2, '0')}T${String(hour + 1).padStart(2, '0')}:10:00.000Z` : null,
    resolutionNote: sample.status === 'resolved'
      ? 'Reviewed and addressed by the moderation team.'
      : sample.status === 'dismissed'
        ? 'Reviewed; no policy issue was confirmed.'
        : null,
  };
});

function cloneReport(report: AdminReport): AdminReport {
  return {
    ...report,
    property: {
      ...report.property,
      city: { ...report.property.city },
      owner: { ...report.property.owner },
    },
    reporter: report.reporter && { ...report.reporter },
    reviewedBy: report.reviewedBy && { ...report.reviewedBy },
  };
}

export function getMockReportRecords(): AdminReport[] {
  return reports.map(cloneReport);
}

export async function listMockReports(
  params: ReportListParams,
): Promise<PaginatedResponse<AdminReport>> {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 220));

  const search = params.search?.trim().toLocaleLowerCase();
  const filtered = reports
    .filter((report) => {
      if (params.reason && report.reason !== params.reason) return false;
      if (params.status && report.status !== params.status) return false;
      if (params.propertyId && report.property.id !== params.propertyId) return false;
      if (search) {
        const searchable = [report.details, report.property.title]
          .filter((value): value is string => Boolean(value))
          .join(' ')
          .toLocaleLowerCase();
        if (!searchable.includes(search)) return false;
      }
      return true;
    })
    .sort((left, right) => {
      const direction = params.sortDirection === 'asc' ? 1 : -1;
      return left.createdAt.localeCompare(right.createdAt) * direction || left.id.localeCompare(right.id);
    });

  const pageSize = Math.min(Math.max(params.pageSize ?? 20, 1), 50);
  const total = filtered.length;
  const totalPages = Math.ceil(total / pageSize);
  const page = Math.max(params.page ?? 1, 1);
  const start = (page - 1) * pageSize;

  return {
    data: filtered.slice(start, start + pageSize).map(cloneReport),
    pagination: { page, pageSize, total, totalPages },
  };
}

export async function getMockReport(reportId: string): Promise<AdminReport> {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 180));
  const report = reports.find((item) => item.id === reportId);
  if (!report) throw new ApiError(404, 'NOT_FOUND', 'Report not found.');
  return cloneReport(report);
}

export async function updateMockReportStatus(
  reportId: string,
  status: ReportStatus,
  note?: string,
): Promise<AdminReport> {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 220));

  const index = reports.findIndex((report) => report.id === reportId);
  if (index === -1) throw new ApiError(404, 'NOT_FOUND', 'Report not found.');

  const trimmedNote = note?.trim();
  const isFinal = status === 'resolved' || status === 'dismissed';
  if (trimmedNote && !isFinal) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'A note is only allowed when the report is resolved or dismissed.',
      'note',
    );
  }
  if (trimmedNote && trimmedNote.length > 1000) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'The note must be 1000 characters or fewer.',
      'note',
    );
  }

  const report = reports[index];
  if (status === 'open' && report.reporter) {
    const hasOpenDuplicate = reports.some((other) =>
      other.id !== report.id &&
      other.status === 'open' &&
      other.property.id === report.property.id &&
      other.reporter?.id === report.reporter?.id,
    );
    if (hasOpenDuplicate) {
      throw new ApiError(
        409,
        'CONFLICT',
        'The same reporter already has an open report about this listing.',
      );
    }
  }

  const updated: AdminReport = {
    ...report,
    status,
    reviewedBy: { id: 'c1000000-0000-4000-8000-000000000001', fullName: 'Meron Admin' },
    reviewedAt: new Date().toISOString(),
    resolutionNote: isFinal && trimmedNote ? trimmedNote : null,
  };
  reports[index] = updated;
  return cloneReport(updated);
}

export async function getMockReportsOverview(): Promise<ReportsOverviewCounts> {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 150));
  return {
    total: reports.length,
    open: reports.filter((report) => report.status === 'open').length,
    reviewing: reports.filter((report) => report.status === 'reviewing').length,
    resolved: reports.filter((report) => report.status === 'resolved').length,
    dismissed: reports.filter((report) => report.status === 'dismissed').length,
  };
}
