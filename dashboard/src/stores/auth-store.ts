import { create } from 'zustand';
import { ApiError } from '../lib/api/api-errors.ts';
import { setAuthUserUpdateHandler } from '../lib/api/index.ts';
import {
  beginNewSession,
  clearSession,
  getAccessToken,
  getTokenState,
  setAuthFailureHandler,
  setSession,
} from '../lib/api/token-manager.ts';
import { authService, type LoginCredentials } from '../services/auth.ts';
import type { AuthUserProfile } from '../types/admin.ts';

let restorationStarted = false;
let restorationInFlight: Promise<boolean> | null = null;

interface AuthStoreState {
  user: AuthUserProfile | null;
  status: 'initializing' | 'unauthenticated' | 'authenticated' | 'loading';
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
  status: 'initializing',
  error: null,
  accessDenied: null,

  login: async (credentials) => {
    const generation = beginNewSession();
    set({
      user: null,
      status: 'loading',
      error: null,
      accessDenied: null,
    });
    try {
      const result = await authService.login(credentials);
      if (getTokenState().generation !== generation) return false;
      if (result.user.role !== 'admin') {
        clearSession(generation);
        set({
          user: null,
          status: 'unauthenticated',
          accessDenied: 'This account does not have administrator access.',
          error: null,
        });
        return false;
      }
      if (!setSession(result.session, generation)) return false;
      set({
        user: result.user,
        status: 'authenticated',
        accessDenied: null,
      });
      return true;
    } catch (error) {
      if (getTokenState().generation !== generation) return false;
      set({
        status: 'unauthenticated',
        error: error instanceof ApiError
          ? error
          : new ApiError(0, 'UNKNOWN_ERROR', 'Unable to sign in.'),
      });
      return false;
    }
  },

  restoreSession: () => {
    if (get().status === 'authenticated') return Promise.resolve(true);
    if (restorationInFlight) return restorationInFlight;
    if (restorationStarted) {
      return Promise.resolve(get().status === 'authenticated');
    }

    restorationStarted = true;
    const generation = getTokenState().generation;
    set({ status: 'initializing', error: null, accessDenied: null });

    restorationInFlight = (async () => {
      try {
        const result = await authService.restoreSession();
        if (getTokenState().generation !== generation) return false;

        if (result.status === 'not_configured') {
          set({ user: null, status: 'unauthenticated' });
          return false;
        }

        if (result.user.role !== 'admin') {
          set({
            user: null,
            status: 'unauthenticated',
            accessDenied: 'This account does not have administrator access.',
          });
          return false;
        }

        if (result.session && !setSession(result.session, generation)) return false;
        set({
          user: result.user,
          status: 'authenticated',
          error: null,
          accessDenied: null,
        });
        return true;
      } catch (error) {
        if (getTokenState().generation !== generation) return false;
        set({
          user: null,
          status: 'unauthenticated',
          error: error instanceof ApiError
            ? error
            : new ApiError(0, 'UNKNOWN_ERROR', 'Unable to restore authentication.'),
        });
        return false;
      } finally {
        restorationInFlight = null;
      }
    })();

    return restorationInFlight;
  },

  logout: async () => {
    const accessToken = getAccessToken();
    clearSession();
    set({
      user: null,
      status: 'unauthenticated',
      error: null,
      accessDenied: null,
    });
    try {
      await authService.logout(accessToken);
    } finally {
      set({
        user: null,
        status: 'unauthenticated',
        accessDenied: null,
      });
    }
  },

  clearError: () => set({ error: null, accessDenied: null }),

  rejectNonAdmin: () => {
    clearSession();
    set({
      user: null,
      status: 'unauthenticated',
      accessDenied: 'This account does not have administrator access.',
    });
  },
}));

setAuthFailureHandler((error) => {
  useAuthStore.setState({
    user: null,
    status: 'unauthenticated',
    error: error instanceof ApiError && error.code !== 'ACCOUNT_REMOVED' ? error : null,
    accessDenied: error instanceof ApiError && error.code === 'ACCOUNT_REMOVED'
      ? 'This account has been removed and can no longer access the dashboard.'
      : null,
  });
});

setAuthUserUpdateHandler((user) => {
  const state = useAuthStore.getState();
  if (
    state.status !== 'authenticated' ||
    state.user?.id !== user.id ||
    user.role !== 'admin'
  ) {
    return false;
  }

  useAuthStore.setState({ user });
  return true;
});
