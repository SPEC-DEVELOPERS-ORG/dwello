import { ApiError } from '../lib/api/api-errors.ts';
import { apiClient } from '../lib/api/index.ts';
import { getTokenState } from '../lib/api/token-manager.ts';
import type {
  AuthUserProfile,
  LoginResponse,
  MeResponse,
  UserRole,
} from '../types/admin.ts';

export interface LoginCredentials {
  email: string;
  password: string;
}

// Service-level result; it does not describe a backend response contract.
export type SessionRestorationResult =
  | { status: 'absent' }
  | {
      status: 'restored';
      user: AuthUserProfile;
    };

const ROLES: readonly UserRole[] = ['renter', 'owner', 'admin'];

function isAuthUserProfile(value: unknown): value is AuthUserProfile {
  if (!value || typeof value !== 'object') return false;
  const user = value as Partial<AuthUserProfile>;
  return typeof user.id === 'string'
    && user.id.length > 0
    && (user.email === null || typeof user.email === 'string')
    && typeof user.fullName === 'string'
    && (user.phone === null || typeof user.phone === 'string')
    && typeof user.role === 'string'
    && ROLES.includes(user.role)
    && typeof user.isVerified === 'boolean'
    && (user.avatarPath === null || typeof user.avatarPath === 'string')
    && typeof user.createdAt === 'string';
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/auth/login', credentials);
    return response.data;
  },

  async restoreSession(): Promise<SessionRestorationResult> {
    if (!getTokenState().session) return { status: 'absent' };

    // authRequired lets the interceptor refresh an expired access token once,
    // using the shared in-flight refresh, before this profile request is sent.
    const response = await apiClient.get<MeResponse>('/auth/me', { authRequired: true });
    if (!isAuthUserProfile(response.data?.user)) {
      throw new ApiError(0, 'INVALID_RESPONSE', 'The server returned an invalid session.');
    }

    return { status: 'restored', user: response.data.user };
  },

  async me(): Promise<MeResponse> {
    const response = await apiClient.get<MeResponse>('/auth/me', { authRequired: true });
    return response.data;
  },

  async logout(accessToken: string | null): Promise<void> {
    if (!accessToken) return;
    await apiClient.post<void>('/auth/logout', undefined, {
      authRequired: false,
      skipAuthRefresh: true,
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },
};
