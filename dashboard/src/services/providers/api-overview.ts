import { apiClient } from '../../lib/api/index.ts';
import type { AdminOverviewResponse, OverviewResponse } from '../../types/admin.ts';

export async function getApiOverview(): Promise<OverviewResponse> {
  const response = await apiClient.get<AdminOverviewResponse>('/admin/overview', {
    authRequired: true,
  });
  const counts = response.data.data;

  return {
    statistics: {
      pendingPropertyReviews: counts.pendingPropertyCount,
      activeListings: counts.activePropertyCount,
      totalRegisteredUsers: counts.userCount,
      openReports: counts.openReportCount,
    },
    propertyReviewQueue: null,
    openReportsQueue: null,
    propertyLifecycle: null,
  };
}
