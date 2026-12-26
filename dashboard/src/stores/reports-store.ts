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
  mutationInProgress: string | null;
  mutationError: ApiError | null;
  fetchReports: (params: ReportListParams) => Promise<void>;
  fetchOverview: () => Promise<void>;
  selectReport: (report: AdminReport | null) => void;
  updateReportStatus: (reportId: string, status: ReportStatus) => Promise<AdminReport | null>;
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

  selectReport: (report) => set({
    selectedReport: report,
    mutationError: null,
  }),

  updateReportStatus: async (reportId, status) => {
    if (get().mutationInProgress) return null;
    set({ mutationInProgress: reportId, mutationError: null });
    try {
      const updated = await reportsService.updateStatus(reportId, status);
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
export const selectReportMutationInProgress = (state: ReportsStoreState) => state.mutationInProgress;
export const selectReportMutationError = (state: ReportsStoreState) => state.mutationError;
