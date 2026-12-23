import { create } from 'zustand';
import { adminService } from '../services/admin.ts';
import { cloneInitialRecords } from '../services/mocks/admin.ts';
import type {
  AdminOperationError,
  OverviewData,
  Property,
  PropertyListParams,
  Report,
  ReportListParams,
  User,
  UserListParams,
} from '../types/admin.ts';

interface AdminStoreState {
  properties: Property[];
  users: User[];
  reports: Report[];
  isLoading: boolean;
  mutationInProgress: string | null;
  error: AdminOperationError | null;

  loadAll: () => Promise<void>;
  loadProperties: (params?: PropertyListParams) => Promise<void>;
  getProperty: (propertyId: string) => Promise<Property | null>;
  approveProperty: (propertyId: string) => Promise<boolean>;
  rejectProperty: (propertyId: string, reason: string) => Promise<boolean>;
  loadUsers: (params?: UserListParams) => Promise<void>;
  getUser: (userId: string) => Promise<User | null>;
  loadReports: (params?: ReportListParams) => Promise<void>;
  getReport: (reportId: string) => Promise<Report | null>;
  updateReportStatus: (reportId: string, status: Report['status']) => Promise<boolean>;
  clearError: () => void;
  resetDemo: () => void;
}

const initial = cloneInitialRecords();

export const useAdminStore = create<AdminStoreState>((set, get) => ({
  properties: initial.properties,
  users: initial.users,
  reports: initial.reports,
  isLoading: false,
  mutationInProgress: null,
  error: null,

  loadAll: async () => {
    set({ isLoading: true, error: null });
    const result = await adminService.getInitialRecords();
    if (result.success) {
      set({
        properties: result.data.properties,
        users: result.data.users,
        reports: result.data.reports,
        isLoading: false,
      });
    } else {
      set({ isLoading: false, error: result.error });
    }
  },

  loadProperties: async (params) => {
    set({ isLoading: true, error: null });
    const result = await adminService.listProperties(get().properties, params);
    set({ isLoading: false, error: result.success ? null : result.error });
  },

  getProperty: async (propertyId) => {
    set({ isLoading: true, error: null });
    const result = await adminService.getProperty(get().properties, propertyId);
    set({ isLoading: false, error: result.success ? null : result.error });
    return result.success ? result.data : null;
  },

  approveProperty: async (propertyId) => {
    if (get().mutationInProgress) return false;
    set({ mutationInProgress: propertyId, error: null });
    const result = await adminService.approveProperty(get().properties, { propertyId });
    if (result.success) {
      set((state) => ({
        properties: state.properties.map((property) =>
          property.id === propertyId ? result.data : property,
        ),
        mutationInProgress: null,
      }));
      return true;
    }
    set({ mutationInProgress: null, error: result.error });
    return false;
  },

  rejectProperty: async (propertyId, reason) => {
    if (get().mutationInProgress) return false;
    set({ mutationInProgress: propertyId, error: null });
    const result = await adminService.rejectProperty(get().properties, {
      propertyId,
      reason,
    });
    if (result.success) {
      set((state) => ({
        properties: state.properties.map((property) =>
          property.id === propertyId ? result.data : property,
        ),
        mutationInProgress: null,
      }));
      return true;
    }
    set({ mutationInProgress: null, error: result.error });
    return false;
  },

  loadUsers: async (params) => {
    set({ isLoading: true, error: null });
    const result = await adminService.listUsers(get().users, params);
    set({ isLoading: false, error: result.success ? null : result.error });
  },

  getUser: async (userId) => {
    set({ isLoading: true, error: null });
    const result = await adminService.getUser(get().users, userId);
    set({ isLoading: false, error: result.success ? null : result.error });
    return result.success ? result.data : null;
  },

  loadReports: async (params) => {
    set({ isLoading: true, error: null });
    const result = await adminService.listReports(get().reports, get().properties, params);
    set({ isLoading: false, error: result.success ? null : result.error });
  },

  getReport: async (reportId) => {
    set({ isLoading: true, error: null });
    const result = await adminService.getReport(get().reports, reportId);
    set({ isLoading: false, error: result.success ? null : result.error });
    return result.success ? result.data : null;
  },

  updateReportStatus: async (reportId, status) => {
    if (get().mutationInProgress) return false;
    set({ mutationInProgress: reportId, error: null });
    const result = await adminService.updateReportStatus(get().reports, {
      reportId,
      status,
    });
    if (result.success) {
      set((state) => ({
        reports: state.reports.map((report) =>
          report.id === reportId ? result.data : report,
        ),
        mutationInProgress: null,
      }));
      return true;
    }
    set({ mutationInProgress: null, error: result.error });
    return false;
  },

  clearError: () => set({ error: null }),

  resetDemo: () => {
    const records = cloneInitialRecords();
    set({
      properties: records.properties,
      users: records.users,
      reports: records.reports,
      isLoading: false,
      mutationInProgress: null,
      error: null,
    });
  },
}));

export const selectProperties = (state: AdminStoreState) => state.properties;
export const selectUsers = (state: AdminStoreState) => state.users;
export const selectReports = (state: AdminStoreState) => state.reports;
export const selectIsLoading = (state: AdminStoreState) => state.isLoading;
export const selectMutationInProgress = (state: AdminStoreState) => state.mutationInProgress;
export const selectAdminError = (state: AdminStoreState) => state.error;

export const selectOverview = (state: AdminStoreState): OverviewData => {
  const pendingProperties = state.properties
    .filter((property) => property.status === 'pending_review')
    .sort((left, right) =>
      (left.submittedAt ?? left.createdAt).localeCompare(
        right.submittedAt ?? right.createdAt,
      ),
    );

  return {
    pendingPropertyCount: pendingProperties.length,
    activePropertyCount: state.properties.filter(
      (property) => property.status === 'active',
    ).length,
    userCount: state.users.length,
    openReportCount: state.reports.filter((report) => report.status === 'open').length,
    pendingProperties,
    openReports: state.reports
      .filter((report) => report.status === 'open')
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
  };
};
