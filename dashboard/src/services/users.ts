import {
  selectPropertiesProvider,
  type PropertiesProviderMode,
} from './properties-provider-selection.ts';
import { ApiError } from '../lib/api/api-errors.ts';
import { getApiUser, listApiUsers, setApiUserVerification } from './providers/api-users.ts';
import { getMockUserStatistics } from './providers/mock-user-statistics.ts';
import { getMockUser, listMockOwnerProperties, listMockUsers, setMockUserVerification } from './providers/mock-users.ts';
import type { PaginatedResponse, UserListParams, UserStatistics, AdministrativeUser, OwnerPropertyListing } from '../types/admin.ts';
import { apiClient } from '../lib/api/index.ts';

const providerMode = selectPropertiesProvider(
  import.meta.env.VITE_ADMIN_DATA_MODE,
  import.meta.env.PROD,
);

export const getUsersProviderMode = (): PropertiesProviderMode => providerMode;

export const usersService = {
  list(params: UserListParams): Promise<PaginatedResponse<AdministrativeUser>> {
    return providerMode === 'mock' ? listMockUsers(params) : listApiUsers(params);
  },
  get(userId: string): Promise<AdministrativeUser> {
    return providerMode === 'mock' ? getMockUser(userId) : getApiUser(userId);
  },
  async getStatistics(): Promise<UserStatistics> {
    if (providerMode !== 'mock') {
      throw new ApiError(
        501,
        'USER_STATISTICS_UNAVAILABLE',
        'User statistics are not available in API mode.',
      );
    }
    return getMockUserStatistics();
  },
  setVerification(userId: string, isVerified: boolean): Promise<AdministrativeUser> {
    return providerMode === 'mock'
      ? setMockUserVerification(userId, isVerified)
      : setApiUserVerification(userId, isVerified);
  },
  listOwnerProperties(ownerId: string): Promise<PaginatedResponse<OwnerPropertyListing>> {
    if (providerMode === 'mock') return listMockOwnerProperties(ownerId);
    return apiClient
      .get<PaginatedResponse<OwnerPropertyListing>>('/admin/properties', {
        authRequired: true,
        params: { ownerId, pageSize: 50 },
      })
      .then((response) => response.data);
  },
};
