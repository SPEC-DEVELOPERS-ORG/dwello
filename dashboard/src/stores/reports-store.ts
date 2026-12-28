import { create } from 'zustand';
import { ApiError, normalizeApiError } from '../lib/api/api-errors.ts';
import { getReportsProviderMode, reportsService } from '../services/reports.ts';
import type {
  AdminReport,
  PaginationMeta,
  ReportListParams,
  ReportReason,
  ReportStatus,
  ReportsOverviewCounts,
} from '../types/admin.ts';

export type ReportsStatus = 'idle' | 'loading' | 'loaded' | 'error';

interface ReportsStoreState {
  reports: AdminReport[];
  pagination: PaginationMeta;
  search: string;
  reason: ReportReason | 'all';
  reportStatus: ReportStatus | 'all';
  page: number;
  pageSize: number;
  status: ReportsStatus;
  error: ApiError | null;
  source: 'mock' | 'api';
  overview: ReportsOverviewCounts | null;
  overviewLoading: boolean;
  overviewError: ApiError | null;
  selectedReport: AdminReport | null;
  selectedLoading: boolean;
  selectedError: ApiError | null;
  mutationInProgress: string | null;
  mutationError: ApiError | null;
  fetchReports: (params: ReportListParams) => Promise<void>;
  fetchReport: (reportId: string) => Promise<AdminReport | null>;
  fetchOverview: () => Promise<void>;
  selectReport: (report: AdminReport | null) => void;
  clearMutationError: () => void;
  clearSelected: () => void;
  updateReportStatus: (reportId: string, status: ReportStatus, note?: string) => Promise<AdminReport | null>;
}

const normalizedError = (
  error: unknown,
  code: string,
  fallback: string,
): ApiError => {
  const normalized = normalizeApiError(error);
  return normalized instanceof ApiError
    ? normalized
    : new ApiError(0, code, normalized.message || fallback);
};

let latestListRequest = 0;
let latestOverviewRequest = 0;
let latestDetailRequest = 0;
const inFlightReportDetails = new Map<string, Promise<AdminReport>>();

export const useReportsStore = create<ReportsStoreState>((set, get) => ({
  reports: [],
  pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
  search: '',
  reason: 'all',
  reportStatus: 'all',
  page: 1,
  pageSize: 20,
  status: 'idle',
  error: null,
  source: getReportsProviderMode(),
  overview: null,
  overviewLoading: false,
  overviewError: null,
  selectedReport: null,
  selectedLoading: false,
  selectedError: null,
  mutationInProgress: null,
  mutationError: null,

  fetchReports: async (params) => {
    const requestId = ++latestListRequest;
    set({
      search: params.search ?? '',
      reason: params.reason ?? 'all',
      reportStatus: params.status ?? 'all',
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      status: 'loading',
      error: null,
    });

    try {
      const result = await reportsService.list(params);
      if (requestId !== latestListRequest) return;
      const selectedReport = get().selectedReport;
      set({
        reports: result.data,
        pagination: result.pagination,
        page: result.pagination.page,
        pageSize: result.pagination.pageSize,
        selectedReport: selectedReport
          ? result.data.find((report) => report.id === selectedReport.id) ?? selectedReport
          : null,
        status: 'loaded',
        error: null,
      });
    } catch (error) {
      if (requestId !== latestListRequest) return;
      set({
        status: 'error',
        error: normalizedError(error, 'REPORTS_FAILED', 'Unable to load reports.'),
      });
    }
  },

  fetchReport: async (reportId) => {
    const requestId = ++latestDetailRequest;
    set({
      selectedReport: null,
      selectedLoading: true,
      selectedError: null,
      mutationError: null,
    });
    let request = inFlightReportDetails.get(reportId);
    if (!request) {
      request = reportsService.get(reportId);
      inFlightReportDetails.set(reportId, request);
    }
    try {
      const report = await request;
      if (requestId !== latestDetailRequest) return null;
      set({
        selectedReport: report,
        selectedLoading: false,
        selectedError: null,
      });
      return report;
    } catch (error) {
      if (requestId !== latestDetailRequest) return null;
      set({
        selectedReport: null,
        selectedLoading: false,
        selectedError: normalizedError(error, 'REPORT_NOT_FOUND', 'This report could not be found.'),
      });
      return null;
    } finally {
      if (inFlightReportDetails.get(reportId) === request) inFlightReportDetails.delete(reportId);
    }
  },

  fetchOverview: async () => {
    const requestId = ++latestOverviewRequest;
    set({ overviewLoading: true, overviewError: null });
    try {
      const overview = await reportsService.getOverview();
      if (requestId !== latestOverviewRequest) return;
      set({ overview, overviewLoading: false, overviewError: null });
    } catch (error) {
      if (requestId !== latestOverviewRequest) return;
      set({
        overviewLoading: false,
        overviewError: normalizedError(error, 'REPORT_OVERVIEW_FAILED', 'Unable to load report statistics.'),
      });
    }
  },

  selectReport: (report) => {
    latestDetailRequest += 1;
    set({
      selectedReport: report,
      selectedLoading: false,
      selectedError: null,
      mutationError: null,
    });
  },

  clearMutationError: () => set({ mutationError: null }),

  clearSelected: () => {
    latestDetailRequest += 1;
    set({
      selectedReport: null,
      selectedLoading: false,
      selectedError: null,
      mutationError: null,
    });
  },

  updateReportStatus: async (reportId, status, note) => {
    const trimmedNote = note?.trim();
    const isFinal = status === 'resolved' || status === 'dismissed';
    if (trimmedNote && !isFinal) {
      set({
        mutationError: new ApiError(
          400,
          'VALIDATION_ERROR',
          'A note is only allowed when the report is resolved or dismissed.',
          'note',
        ),
      });
      return null;
    }
    if (trimmedNote && trimmedNote.length > 1000) {
      set({
        mutationError: new ApiError(
          400,
          'VALIDATION_ERROR',
          'The note must be 1000 characters or fewer.',
          'note',
        ),
      });
      return null;
    }
    if (get().mutationInProgress) return null;
    set({ mutationInProgress: reportId, mutationError: null });
    try {
      const updated = await reportsService.updateStatus(
        reportId,
        status,
        isFinal && trimmedNote ? trimmedNote : undefined,
      );
      latestListRequest += 1;
      set((state) => ({
        reports: state.reports.map((report) => report.id === reportId ? updated : report),
        selectedReport: state.selectedReport?.id === reportId ? updated : state.selectedReport,
        mutationInProgress: null,
        mutationError: null,
      }));
      return updated;
    } catch (error) {
      set({
        mutationInProgress: null,
        mutationError: normalizedError(error, 'REPORT_UPDATE_FAILED', 'Unable to update this report.'),
      });
      return null;
    }
  },
}));

export const selectReports = (state: ReportsStoreState) => state.reports;
export const selectReportsPagination = (state: ReportsStoreState) => state.pagination;
export const selectReportsStatus = (state: ReportsStoreState) => state.status;
export const selectReportsError = (state: ReportsStoreState) => state.error;
export const selectReportsSource = (state: ReportsStoreState) => state.source;
export const selectReportsOverview = (state: ReportsStoreState) => state.overview;
export const selectReportsOverviewLoading = (state: ReportsStoreState) => state.overviewLoading;
export const selectReportsOverviewError = (state: ReportsStoreState) => state.overviewError;
export const selectSelectedReport = (state: ReportsStoreState) => state.selectedReport;
export const selectSelectedReportLoading = (state: ReportsStoreState) => state.selectedLoading;
export const selectSelectedReportError = (state: ReportsStoreState) => state.selectedError;
export const selectReportMutationInProgress = (state: ReportsStoreState) => state.mutationInProgress;
export const selectReportMutationError = (state: ReportsStoreState) => state.mutationError;
