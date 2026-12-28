import { apiClient } from '../../lib/api/index.ts';
import type {
  AdminReport,
  PaginatedResponse,
  ReportListParams,
  ReportsOverviewCounts,
  ReportStatus,
} from '../../types/admin.ts';

const statuses: ReportStatus[] = ['open', 'reviewing', 'resolved', 'dismissed'];

export async function listApiReports(
  params: ReportListParams,
): Promise<PaginatedResponse<AdminReport>> {
  const response = await apiClient.get<PaginatedResponse<AdminReport>>('/admin/reports', {
    authRequired: true,
    params,
  });
  return response.data;
}

export async function updateApiReportStatus(
  reportId: string,
  status: ReportStatus,
): Promise<AdminReport> {
  const response = await apiClient.patch<{ data: AdminReport }>(
    `/admin/reports/${encodeURIComponent(reportId)}/status`,
    { status },
    { authRequired: true },
  );
  return response.data.data;
}

export async function getApiReportsOverview(): Promise<ReportsOverviewCounts> {
  const [all, ...byStatus] = await Promise.all([
    listApiReports({ page: 1, pageSize: 1 }),
    ...statuses.map((status) => listApiReports({ status, page: 1, pageSize: 1 })),
  ]);

  return {
    total: all.pagination.total,
    open: byStatus[0].pagination.total,
    reviewing: byStatus[1].pagination.total,
    resolved: byStatus[2].pagination.total,
    dismissed: byStatus[3].pagination.total,
  };
}
