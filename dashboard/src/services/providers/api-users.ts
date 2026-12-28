import { apiClient } from '../../lib/api/index.ts';
import type {
  AdministrativeUser,
  PaginatedResponse,
  UserListParams,
} from '../../types/admin.ts';

export async function listApiUsers(
  params: UserListParams,
): Promise<PaginatedResponse<AdministrativeUser>> {
  const response = await apiClient.get<PaginatedResponse<AdministrativeUser>>('/admin/users', {
    authRequired: true,
    params,
  });
  return response.data;
}

export async function getApiUser(userId: string): Promise<AdministrativeUser> {
  const response = await apiClient.get<{ data: AdministrativeUser }>(
    `/admin/users/${encodeURIComponent(userId)}`,
    { authRequired: true },
  );
  return response.data.data;
}

export async function setApiUserVerification(
  userId: string,
  isVerified: boolean,
): Promise<AdministrativeUser> {
  const response = await apiClient.put<{ data: AdministrativeUser }>(
    `/admin/users/${encodeURIComponent(userId)}/verification`,
    { isVerified },
    { authRequired: true },
  );
  return response.data.data;
}

export async function removeApiUser(
  userId: string,
  reason: string,
): Promise<AdministrativeUser> {
  const response = await apiClient.post<{ data: AdministrativeUser }>(
    `/admin/users/${encodeURIComponent(userId)}/remove`,
    { reason },
    { authRequired: true },
  );
  return response.data.data;
}
