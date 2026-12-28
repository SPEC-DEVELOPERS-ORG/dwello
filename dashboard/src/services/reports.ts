import {
  adminDataProviderMode,
  type AdminDataProviderMode,
} from './admin-data-provider-selection.ts';
import {
  getApiReport,
  getApiReportsOverview,
  listApiReports,
  updateApiReportStatus,
} from './providers/api-reports.ts';
import {
  getMockReport,
  getMockReportsOverview,
  listMockReports,
  updateMockReportStatus,
} from './providers/mock-reports.ts';
import type {
  AdminReport,
  PaginatedResponse,
  ReportListParams,
  ReportsOverviewCounts,
  ReportStatus,
} from '../types/admin.ts';

export const getReportsProviderMode = (): AdminDataProviderMode => adminDataProviderMode;

export const reportsService = {
  list(params: ReportListParams): Promise<PaginatedResponse<AdminReport>> {
    return adminDataProviderMode === 'mock' ? listMockReports(params) : listApiReports(params);
  },
  get(reportId: string): Promise<AdminReport> {
    return adminDataProviderMode === 'mock' ? getMockReport(reportId) : getApiReport(reportId);
  },
  getOverview(): Promise<ReportsOverviewCounts> {
    return adminDataProviderMode === 'mock' ? getMockReportsOverview() : getApiReportsOverview();
  },
  updateStatus(reportId: string, status: ReportStatus, note?: string): Promise<AdminReport> {
    return adminDataProviderMode === 'mock'
      ? updateMockReportStatus(reportId, status, note)
      : updateApiReportStatus(reportId, status, note);
  },
};
