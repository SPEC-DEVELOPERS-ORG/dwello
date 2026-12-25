import { apiClient } from '../lib/api/index.ts';
import type {
  AuthSession,
  AuthUserProfile,
  LoginResponse,
  MeResponse,
} from '../types/admin.ts';

export interface LoginCredentials {
  email: string;
  password: string;
}

// Service-level result; it does not describe a backend response contract.
export type SessionRestorationResult =
  | { status: 'not_configured' }
  | {
      status: 'restored';
      user: AuthUserProfile;
      session: AuthSession | null;
    };

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/auth/login', credentials);
    return response.data;
  },

  async restoreSession(): Promise<SessionRestorationResult> {
    return { status: 'not_configured' };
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
