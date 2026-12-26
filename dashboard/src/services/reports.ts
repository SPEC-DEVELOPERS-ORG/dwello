import {
  selectPropertiesProvider,
  type PropertiesProviderMode,
} from './properties-provider-selection.ts';
import { listApiReports, getApiReportsOverview, updateApiReportStatus } from './providers/api-reports.ts';
import { listMockReports, getMockReportsOverview, updateMockReportStatus } from './providers/mock-reports.ts';
import type {
  AdminReport,
  PaginatedResponse,
  ReportListParams,
  ReportsOverviewCounts,
  ReportStatus,
} from '../types/admin.ts';

const providerMode = selectPropertiesProvider(
  import.meta.env.VITE_ADMIN_DATA_MODE,
  import.meta.env.PROD,
);

export const getReportsProviderMode = (): PropertiesProviderMode => providerMode;

export const reportsService = {
  list(params: ReportListParams): Promise<PaginatedResponse<AdminReport>> {
    return providerMode === 'mock' ? listMockReports(params) : listApiReports(params);
  },
  getOverview(): Promise<ReportsOverviewCounts> {
    return providerMode === 'mock' ? getMockReportsOverview() : getApiReportsOverview();
  },
  updateStatus(reportId: string, status: ReportStatus): Promise<AdminReport> {
    return providerMode === 'mock'
      ? updateMockReportStatus(reportId, status)
      : updateApiReportStatus(reportId, status);
  },
};
