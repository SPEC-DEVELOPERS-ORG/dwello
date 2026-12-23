import { create } from 'zustand';
import {
  ApiError,
  clearInMemorySession,
  setAuthFailureHandler,
} from '../lib/api.ts';
import { authService, type LoginCredentials } from '../services/auth.ts';
import type { AuthSession, AuthUserProfile } from '../types/admin.ts';

interface AuthStoreState {
  user: AuthUserProfile | null;
  session: AuthSession | null;
  status: 'unauthenticated' | 'authenticated' | 'loading';
  error: ApiError | null;
  accessDenied: string | null;
  login: (credentials: LoginCredentials) => Promise<boolean>;
  restoreSession: () => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
  rejectNonAdmin: () => void;
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  user: null,
  session: null,
  status: 'unauthenticated',
  error: null,
  accessDenied: null,

  login: async (credentials) => {
    set({ status: 'loading', error: null, accessDenied: null });
    try {
      const result = await authService.login(credentials);
      if (result.user.role !== 'admin') {
        clearInMemorySession();
        set({
          user: null,
          session: null,
          status: 'unauthenticated',
          accessDenied: 'This account does not have administrator access.',
          error: null,
        });
        return false;
      }
      set({
        user: result.user,
        session: result.session,
        status: 'authenticated',
        accessDenied: null,
      });
      return true;
    } catch (error) {
      set({
        status: 'unauthenticated',
        error: error instanceof ApiError
          ? error
          : new ApiError(0, 'UNKNOWN_ERROR', 'Unable to sign in.'),
      });
      return false;
    }
  },

  restoreSession: async () => {
    if (!get().session) return false;
    set({ status: 'loading', error: null });
    try {
      const result = await authService.me();
      if (result.user.role !== 'admin') {
        clearInMemorySession();
        set({
          user: null,
          session: null,
          status: 'unauthenticated',
          accessDenied: 'This account does not have administrator access.',
        });
        return false;
      }
      set({ user: result.user, status: 'authenticated' });
      return true;
    } catch (error) {
      clearInMemorySession();
      set({
        user: null,
        session: null,
        status: 'unauthenticated',
        error: error instanceof ApiError
          ? error
          : new ApiError(0, 'UNKNOWN_ERROR', 'Unable to restore authentication.'),
      });
      return false;
    }
  },

  logout: async () => {
    set({ status: 'loading', error: null });
    try {
      await authService.logout();
    } finally {
      set({
        user: null,
        session: null,
        status: 'unauthenticated',
        accessDenied: null,
      });
    }
  },

  clearError: () => set({ error: null, accessDenied: null }),

  rejectNonAdmin: () => set({
    user: null,
    session: null,
    status: 'unauthenticated',
    accessDenied: 'This account does not have administrator access.',
  }),
}));

setAuthFailureHandler(() => {
  useAuthStore.setState({
    user: null,
    session: null,
    status: 'unauthenticated',
    accessDenied: null,
  });
});
