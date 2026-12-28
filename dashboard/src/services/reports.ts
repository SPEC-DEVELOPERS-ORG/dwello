import {
  adminDataProviderMode,
  type AdminDataProviderMode,
} from './admin-data-provider-selection.ts';
import { listApiReports, getApiReportsOverview, updateApiReportStatus } from './providers/api-reports.ts';
import { listMockReports, getMockReportsOverview, updateMockReportStatus } from './providers/mock-reports.ts';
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
  getOverview(): Promise<ReportsOverviewCounts> {
    return adminDataProviderMode === 'mock' ? getMockReportsOverview() : getApiReportsOverview();
  },
  updateStatus(reportId: string, status: ReportStatus): Promise<AdminReport> {
    return adminDataProviderMode === 'mock'
      ? updateMockReportStatus(reportId, status)
      : updateApiReportStatus(reportId, status);
  },
};
