import {
  adminDataProviderMode,
  type AdminDataProviderMode,
} from './admin-data-provider-selection.ts';
import { ApiError } from '../lib/api/api-errors.ts';
import { getApiUser, listApiUsers, removeApiUser, setApiUserVerification } from './providers/api-users.ts';
import { getMockUserStatistics } from './providers/mock-user-statistics.ts';
import { getMockUser, listMockOwnerProperties, listMockUsers, removeMockUser, setMockUserVerification } from './providers/mock-users.ts';
import type { PaginatedResponse, UserListParams, UserStatistics, AdministrativeUser, OwnerPropertyListing } from '../types/admin.ts';
import { apiClient } from '../lib/api/index.ts';

export const getUsersProviderMode = (): AdminDataProviderMode => adminDataProviderMode;

export const usersService = {
  list(params: UserListParams): Promise<PaginatedResponse<AdministrativeUser>> {
    return adminDataProviderMode === 'mock' ? listMockUsers(params) : listApiUsers(params);
  },
  get(userId: string): Promise<AdministrativeUser> {
    return adminDataProviderMode === 'mock' ? getMockUser(userId) : getApiUser(userId);
  },
  async getStatistics(): Promise<UserStatistics> {
    if (adminDataProviderMode !== 'mock') {
      throw new ApiError(
        501,
        'USER_STATISTICS_UNAVAILABLE',
        'User statistics are not available in API mode.',
      );
    }
    return getMockUserStatistics();
  },
  setVerification(userId: string, isVerified: boolean): Promise<AdministrativeUser> {
    return adminDataProviderMode === 'mock'
      ? setMockUserVerification(userId, isVerified)
      : setApiUserVerification(userId, isVerified);
  },
  remove(userId: string, reason: string): Promise<AdministrativeUser> {
    return adminDataProviderMode === 'mock'
      ? removeMockUser(userId, reason)
      : removeApiUser(userId, reason);
  },
  listOwnerProperties(ownerId: string): Promise<PaginatedResponse<OwnerPropertyListing>> {
    if (adminDataProviderMode === 'mock') return listMockOwnerProperties(ownerId);
    return apiClient
      .get<PaginatedResponse<OwnerPropertyListing>>('/admin/properties', {
        authRequired: true,
        params: { ownerId, pageSize: 50 },
      })
      .then((response) => response.data);
  },
};
