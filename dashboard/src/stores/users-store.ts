import { create } from 'zustand';
import { ApiError, normalizeApiError } from '../lib/api/api-errors.ts';
import { getUsersProviderMode, usersService } from '../services/users.ts';
import type {
  AdministrativeUser,
  OwnerPropertyListing,
  PaginationMeta,
  UserListParams,
  UserRole,
  UserStatistics,
} from '../types/admin.ts';

export type UsersStatus = 'idle' | 'loading' | 'loaded' | 'error';
export type OwnerPropertiesStatus = 'idle' | 'loading' | 'loaded' | 'error';

interface OwnerPropertiesState {
  status: OwnerPropertiesStatus;
  properties: OwnerPropertyListing[];
  error: ApiError | null;
}

interface UsersStoreState {
  users: AdministrativeUser[];
  pagination: PaginationMeta;
  search: string;
  role: UserRole | 'all';
  verification: NonNullable<UserListParams['verification']> | 'all';
  account: NonNullable<UserListParams['account']>;
  page: number;
  pageSize: number;
  status: UsersStatus;
  error: ApiError | null;
  source: 'mock' | 'api';
  statistics: UserStatistics | null;
  statisticsLoading: boolean;
  statisticsError: ApiError | null;
  selectedUser: AdministrativeUser | null;
  selectedLoading: boolean;
  selectedError: ApiError | null;
  mutationError: ApiError | null;
  ownerProperties: Record<string, OwnerPropertiesState>;
  mutationInProgress: string | null;
  fetchUsers: (params: UserListParams) => Promise<void>;
  fetchStatistics: () => Promise<void>;
  fetchUser: (userId: string) => Promise<AdministrativeUser | null>;
  fetchOwnerProperties: (ownerId: string, refresh?: boolean) => Promise<void>;
  setVerification: (userId: string, isVerified: boolean) => Promise<boolean>;
  removeUser: (userId: string, reason: string) => Promise<boolean>;
  clearMutationError: () => void;
  clearSelected: () => void;
}

const normalizeError = (error: unknown, fallbackCode: string, fallbackMessage: string): ApiError => {
  const normalized = normalizeApiError(error);
  return normalized instanceof ApiError
    ? normalized
    : new ApiError(0, fallbackCode, normalized.message || fallbackMessage);
};

let latestListRequest = 0;
let latestDetailRequest = 0;

export const useUsersStore = create<UsersStoreState>((set) => ({
  users: [],
  pagination: { page: 1, pageSize: 20, total: 0, totalPages: 1 },
  search: '',
  role: 'all',
  verification: 'all',
  account: 'active',
  page: 1,
  pageSize: 20,
  status: 'idle',
  error: null,
  source: getUsersProviderMode(),
  statistics: null,
  statisticsLoading: false,
  statisticsError: null,
  selectedUser: null,
  selectedLoading: false,
  selectedError: null,
  mutationError: null,
  ownerProperties: {},
  mutationInProgress: null,

  fetchUsers: async (params) => {
    const requestId = ++latestListRequest;
    set({
      search: params.search ?? '',
      role: params.role ?? 'all',
      verification: params.verification ?? 'all',
      account: params.account ?? 'active',
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      status: 'loading',
      error: null,
    });

    try {
      const result = await usersService.list(params);
      if (requestId !== latestListRequest) return;
      set({
        users: result.data,
        pagination: result.pagination,
        page: result.pagination.page,
        pageSize: result.pagination.pageSize,
        status: 'loaded',
        error: null,
      });
    } catch (error) {
      if (requestId !== latestListRequest) return;
      set({
        status: 'error',
        error: normalizeError(error, 'USERS_FAILED', 'Unable to load users.'),
      });
    }
  },

  fetchStatistics: async () => {
    set({ statisticsLoading: true, statisticsError: null });
    try {
      const statistics = await usersService.getStatistics();
      set({ statistics, statisticsLoading: false, statisticsError: null });
    } catch (error) {
      set({
        statisticsLoading: false,
        statisticsError: normalizeError(
          error,
          'USER_STATISTICS_FAILED',
          'Unable to load user statistics.',
        ),
      });
    }
  },

  fetchUser: async (userId) => {
    const requestId = ++latestDetailRequest;
    set({ selectedUser: null, selectedLoading: true, selectedError: null, mutationError: null });
    try {
      const user = await usersService.get(userId);
      if (requestId !== latestDetailRequest) return null;
      set({ selectedUser: user, selectedLoading: false, selectedError: null });
      return user;
    } catch (error) {
      if (requestId !== latestDetailRequest) return null;
      set({
        selectedUser: null,
        selectedLoading: false,
        selectedError: normalizeError(error, 'USER_NOT_FOUND', 'This user could not be found.'),
      });
      return null;
    }
  },

  fetchOwnerProperties: async (ownerId, refresh = false) => {
    const cached = useUsersStore.getState().ownerProperties[ownerId];
    if (!refresh && cached && (cached.status === 'loaded' || cached.status === 'loading')) return;

    set((state) => ({
      ownerProperties: {
        ...state.ownerProperties,
        [ownerId]: { status: 'loading', properties: cached?.properties ?? [], error: null },
      },
    }));

    try {
      const result = await usersService.listOwnerProperties(ownerId);
      set((state) => ({
        ownerProperties: {
          ...state.ownerProperties,
          [ownerId]: { status: 'loaded', properties: result.data, error: null },
        },
      }));
    } catch (error) {
      set((state) => ({
        ownerProperties: {
          ...state.ownerProperties,
          [ownerId]: {
            status: 'error',
            properties: [],
            error: normalizeError(error, 'OWNER_PROPERTIES_FAILED', 'Unable to load owned properties.'),
          },
        },
      }));
    }
  },

  setVerification: async (userId, isVerified) => {
    if (useUsersStore.getState().mutationInProgress) return false;
    set({ mutationInProgress: userId, mutationError: null });
    try {
      const updated = await usersService.setVerification(userId, isVerified);
      set((state) => ({
        selectedUser: state.selectedUser?.id === userId ? updated : state.selectedUser,
        users: state.users.map((user) => user.id === userId ? updated : user),
        mutationInProgress: null,
        mutationError: null,
      }));
      return true;
    } catch (error) {
      set({
        mutationInProgress: null,
        mutationError: normalizeError(
          error,
          'VERIFICATION_FAILED',
          'Unable to update owner verification.',
        ),
      });
      return false;
    }
  },

  removeUser: async (userId, reason) => {
    const trimmed = reason.trim();
    if (trimmed.length < 3 || trimmed.length > 1000) {
      set({
        mutationError: new ApiError(
          400,
          'VALIDATION_ERROR',
          'The removal reason must be between 3 and 1000 characters.',
          'reason',
        ),
      });
      return false;
    }
    if (useUsersStore.getState().mutationInProgress) return false;
    set({ mutationInProgress: userId, mutationError: null });
    try {
      const updated = await usersService.remove(userId, trimmed);
      set((state) => {
        const shouldHideFromActive = state.account === 'active';
        const existedInList = state.users.some((user) => user.id === userId);
        return {
          selectedUser: state.selectedUser?.id === userId ? updated : state.selectedUser,
          users: shouldHideFromActive
            ? state.users.filter((user) => user.id !== userId)
            : state.users.map((user) => user.id === userId ? updated : user),
          pagination: shouldHideFromActive && existedInList
            ? { ...state.pagination, total: Math.max(0, state.pagination.total - 1) }
            : state.pagination,
          mutationInProgress: null,
          mutationError: null,
        };
      });
      return true;
    } catch (error) {
      set({
        mutationInProgress: null,
        mutationError: normalizeError(
          error,
          'USER_REMOVAL_FAILED',
          'Unable to remove this user account.',
        ),
      });
      return false;
    }
  },

  clearMutationError: () => set({ mutationError: null }),

  clearSelected: () => {
    latestDetailRequest += 1;
    set({
      selectedUser: null,
      selectedLoading: false,
      selectedError: null,
      mutationError: null,
    });
  },
}));

export const selectUsers = (state: UsersStoreState) => state.users;
export const selectUsersPagination = (state: UsersStoreState) => state.pagination;
export const selectUsersStatus = (state: UsersStoreState) => state.status;
export const selectUsersError = (state: UsersStoreState) => state.error;
export const selectUsersSource = (state: UsersStoreState) => state.source;
export const selectUserStatistics = (state: UsersStoreState) => state.statistics;
export const selectUserStatisticsLoading = (state: UsersStoreState) => state.statisticsLoading;
export const selectUserStatisticsError = (state: UsersStoreState) => state.statisticsError;
export const selectSelectedUser = (state: UsersStoreState) => state.selectedUser;
export const selectSelectedUserLoading = (state: UsersStoreState) => state.selectedLoading;
export const selectSelectedUserError = (state: UsersStoreState) => state.selectedError;
export const selectOwnerProperties = (state: UsersStoreState, ownerId: string) =>
  state.ownerProperties[ownerId];
export const selectUserMutationInProgress = (state: UsersStoreState) => state.mutationInProgress;
export const selectUserMutationError = (state: UsersStoreState) => state.mutationError;
