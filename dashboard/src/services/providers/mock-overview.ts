import type { OverviewResponse, PropertyStatus } from '../../types/admin.ts';
import { getMockPropertyRecords } from '../mocks/property-repository.ts';
import { getMockReportRecords } from './mock-reports.ts';
import { getMockActiveUserCount } from './mock-users.ts';

const buildMockOverview = (): OverviewResponse => {
  const properties = getMockPropertyRecords();
  const openReports = getMockReportRecords()
    .filter((report) => report.status === 'open')
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt) || left.id.localeCompare(right.id));
  const pending = properties
    .filter((property) => property.status === 'pending_review')
    .sort((left, right) => (left.submittedAt ?? left.createdAt).localeCompare(right.submittedAt ?? right.createdAt));
  const lifecycle: Record<PropertyStatus, number> = {
    draft: 0,
    pending_review: 0,
    active: 0,
    rented: 0,
    rejected: 0,
    archived: 0,
  };
  properties.forEach((property) => lifecycle[property.status] += 1);

  return {
    statistics: {
      pendingPropertyReviews: pending.length,
      activeListings: lifecycle.active,
      totalRegisteredUsers: getMockActiveUserCount(),
      openReports: openReports.length,
    },
    propertyReviewQueue: pending.map((property) => ({
      id: property.id,
      title: property.title,
      propertyType: property.propertyType,
      city: property.city,
      subCity: property.subCity,
      area: property.area,
      monthlyRent: property.monthlyRent,
      currency: property.currency,
      status: property.status,
      submittedAt: property.submittedAt,
      createdAt: property.createdAt,
      owner: property.owner,
    })),
    openReportsQueue: openReports.slice(0, 3).map((report) => ({
      id: report.id,
      reason: report.reason,
      status: report.status,
      createdAt: report.createdAt,
      details: report.details,
      property: {
        id: report.property.id,
        title: report.property.title,
        city: report.property.city,
        subCity: report.property.subCity,
      },
      reporter: report.reporter,
    })),
    propertyLifecycle: lifecycle,
  };
};

export async function getMockOverview(): Promise<OverviewResponse> {
  await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 280));
  return buildMockOverview();
}
