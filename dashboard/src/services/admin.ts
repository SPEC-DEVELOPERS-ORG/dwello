import { cloneInitialRecords } from './mocks/admin.ts';
import type {
  ApprovePropertyParams,
  OverviewData,
  OperationResult,
  Property,
  PropertyListParams,
  RejectPropertyParams,
  Report,
  ReportListParams,
  UpdateReportStatusParams,
  User,
  UserListParams,
} from '../types/admin.ts';

const delay = () => new Promise<void>((resolve) => window.setTimeout(resolve, 120));

function success<T>(data: T): OperationResult<T> {
  return { success: true, data };
}

function failure<T>(code: 'NOT_FOUND' | 'INVALID_OPERATION' | 'VALIDATION_ERROR', message: string, field?: string): OperationResult<T> {
  return { success: false, error: { code, message, field } };
}

function sortByDate<T extends { createdAt: string }>(records: readonly T[], direction: 'asc' | 'desc' = 'desc') {
  return [...records].sort((left, right) => {
    const comparison = left.createdAt.localeCompare(right.createdAt);
    return direction === 'asc' ? comparison : -comparison;
  });
}

export const adminService = {
  async getInitialRecords() {
    await delay();
    return success(cloneInitialRecords());
  },

  async getOverview(properties: readonly Property[], users: readonly User[], reports: readonly Report[]) {
    await delay();
    const pendingProperties = [...properties]
      .filter((property) => property.status === 'pending_review')
      .sort((left, right) =>
        (left.submittedAt ?? left.createdAt).localeCompare(right.submittedAt ?? right.createdAt),
      );
    const openReports = sortByDate(reports.filter((report) => report.status === 'open'), 'desc');
    return success<OverviewData>({
      pendingPropertyCount: pendingProperties.length,
      activePropertyCount: properties.filter((property) => property.status === 'active').length,
      userCount: users.length,
      openReportCount: reports.filter((report) => report.status === 'open').length,
      pendingProperties,
      openReports,
    });
  },

  async listProperties(properties: readonly Property[], params: PropertyListParams = {}) {
    await delay();
    const search = params.search?.trim().toLowerCase();
    let records = properties.filter((property) => {
      if (params.status && property.status !== params.status) return false;
      if (params.propertyType && property.propertyType !== params.propertyType) return false;
      if (params.location && property.location !== params.location) return false;
      if (search && !`${property.title} ${property.location}`.toLowerCase().includes(search)) return false;
      return true;
    });

    if (params.sortBy) {
      const direction = params.sortDirection === 'asc' ? 1 : -1;
      records = [...records].sort((left, right) => {
        if (params.sortBy === 'monthlyRent') {
          return (left.monthlyRent - right.monthlyRent) * direction;
        }
        const leftValue = left[params.sortBy!] ?? '';
        const rightValue = right[params.sortBy!] ?? '';
        return leftValue.localeCompare(rightValue) * direction;
      });
    }

    return success(records);
  },

  async getProperty(properties: readonly Property[], propertyId: string) {
    await delay();
    const property = properties.find((record) => record.id === propertyId);
    return property ? success(property) : failure<Property>('NOT_FOUND', 'Property not found', 'propertyId');
  },

  async approveProperty(properties: readonly Property[], params: ApprovePropertyParams) {
    await delay();
    const property = properties.find((record) => record.id === params.propertyId);
    if (!property) return failure<Property>('NOT_FOUND', 'Property not found', 'propertyId');
    if (property.status !== 'pending_review') {
      return failure<Property>('INVALID_OPERATION', 'Only pending-review properties can be approved');
    }
    return success<Property>({
      ...property,
      status: 'active',
      rejectionReason: null,
      updatedAt: new Date().toISOString(),
    });
  },

  async rejectProperty(properties: readonly Property[], params: RejectPropertyParams) {
    await delay();
    const reason = params.reason.trim();
    if (!reason) return failure<Property>('VALIDATION_ERROR', 'A rejection reason is required', 'reason');
    const property = properties.find((record) => record.id === params.propertyId);
    if (!property) return failure<Property>('NOT_FOUND', 'Property not found', 'propertyId');
    if (property.status !== 'pending_review') {
      return failure<Property>('INVALID_OPERATION', 'Only pending-review properties can be rejected');
    }
    return success<Property>({
      ...property,
      status: 'rejected',
      rejectionReason: reason,
      updatedAt: new Date().toISOString(),
    });
  },

  async listUsers(users: readonly User[], params: UserListParams = {}) {
    await delay();
    const search = params.search?.trim().toLowerCase();
    return success(users.filter((user) => {
      if (params.role && user.role !== params.role) return false;
      if (params.verification === 'verified' && user.isVerified !== true) return false;
      if (params.verification === 'unverified' && user.isVerified !== false) return false;
      if (search && !`${user.fullName} ${user.email}`.toLowerCase().includes(search)) return false;
      return true;
    }));
  },

  async getUser(users: readonly User[], userId: string) {
    await delay();
    const user = users.find((record) => record.id === userId);
    return user ? success(user) : failure<User>('NOT_FOUND', 'User not found', 'userId');
  },

  async listReports(
    reports: readonly Report[],
    properties: readonly Property[],
    params: ReportListParams = {},
  ) {
    await delay();
    const search = params.search?.trim().toLowerCase();
    let records = reports.filter((report) => {
      if (params.reason && report.reason !== params.reason) return false;
      if (params.status && report.status !== params.status) return false;
      if (search) {
        const property = properties.find((record) => record.id === report.propertyId);
        if (!`${report.details ?? ''} ${property?.title ?? ''}`.toLowerCase().includes(search)) return false;
      }
      return true;
    });
    records = sortByDate(records, params.sortDirection ?? 'desc');
    return success(records);
  },

  async getReport(reports: readonly Report[], reportId: string) {
    await delay();
    const report = reports.find((record) => record.id === reportId);
    return report ? success(report) : failure<Report>('NOT_FOUND', 'Report not found', 'reportId');
  },

  async updateReportStatus(reports: readonly Report[], params: UpdateReportStatusParams) {
    await delay();
    const report = reports.find((record) => record.id === params.reportId);
    if (!report) return failure<Report>('NOT_FOUND', 'Report not found', 'reportId');
    const validStatuses: readonly Report['status'][] = ['open', 'reviewing', 'resolved', 'dismissed'];
    if (!validStatuses.includes(params.status)) {
      return failure<Report>('VALIDATION_ERROR', 'Invalid report status', 'status');
    }
    return success<Report>({ ...report, status: params.status });
  },
};
