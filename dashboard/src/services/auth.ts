import {
  apiFetch,
  clearInMemorySession,
  setInMemorySession,
} from '../lib/api.ts';
import type {
  LoginResponse,
  MeResponse,
} from '../types/admin.ts';

export interface LoginCredentials {
  email: string;
  password: string;
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const result = await apiFetch<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
      retryAfterRefresh: false,
    });
    setInMemorySession(result.session);
    return result;
  },

  async me(): Promise<MeResponse> {
    return apiFetch<MeResponse>('/auth/me', {
      authenticated: true,
    });
  },

  async refresh(refreshToken: string): Promise<LoginResponse> {
    try {
      const result = await apiFetch<LoginResponse>('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
        retryAfterRefresh: false,
      });
      setInMemorySession(result.session);
      return result;
    } catch (error) {
      clearInMemorySession();
      throw error;
    }
  },

  async logout(): Promise<void> {
    try {
      await apiFetch<void>('/auth/logout', {
        method: 'POST',
        authenticated: true,
      });
    } finally {
      clearInMemorySession();
    }
  },
};
