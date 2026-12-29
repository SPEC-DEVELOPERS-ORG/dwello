import { create } from 'zustand';
import { ApiError } from '../lib/api/api-errors.ts';
import { apiClient, refreshStoredSession, setAuthUserUpdateHandler } from '../lib/api/index.ts';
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
    if (get().status === 'authenticated' && get().user?.role === 'admin') {
      return Promise.resolve(true);
    }
    if (restorationInFlight) return restorationInFlight;
    if (restorationStarted) {
      return Promise.resolve(get().status === 'authenticated' && get().user?.role === 'admin');
    }

    restorationStarted = true;
    const generation = getTokenState().generation;
    set({ status: 'initializing', error: null, accessDenied: null });

    restorationInFlight = (async () => {
      try {
        const result = await authService.restoreSession();
        if (getTokenState().generation !== generation) return false;

        if (result.status === 'absent') {
          set({ user: null, status: 'unauthenticated' });
          return false;
        }

        if (result.user.role !== 'admin') {
          clearSession(generation);
          set({
            user: null,
            status: 'unauthenticated',
            error: null,
            accessDenied: 'This account does not have administrator access.',
          });
          return false;
        }

        if (getTokenState().generation !== generation || !getTokenState().session) return false;
        set({
          user: result.user,
          status: 'authenticated',
          error: null,
          accessDenied: null,
        });
        return true;
      } catch (error) {
        if (getTokenState().generation !== generation) return false;
        const apiError = error instanceof ApiError
          ? error
          : new ApiError(0, 'UNKNOWN_ERROR', 'Unable to restore authentication.');
        if (isTerminalAuthFailure(apiError)) clearSession(generation);
        const removed = apiError.code === 'ACCOUNT_REMOVED';
        set({
          user: null,
          status: 'unauthenticated',
          error: removed ? null : apiError,
          accessDenied: removed
            ? 'This account has been removed and can no longer access the dashboard.'
            : apiError.code === 'FORBIDDEN'
              ? 'This account does not have administrator access.'
              : null,
        });
        return false;
      } finally {
        restorationInFlight = null;
      }
    })();

    return restorationInFlight;
  },

  logout: async () => {
    const state = getTokenState();
    let accessToken = state.session?.accessToken ?? null;

    // Logout requires a live access token. Refresh once when it is expired so
    // the server can revoke the session, sharing any refresh already in flight.
    if (
      state.session
      && state.session.expiresAt <= Math.floor(Date.now() / 1000) + 30
    ) {
      try {
        const refreshed = await refreshStoredSession(apiClient);
        if (getTokenState().generation === state.generation) {
          accessToken = refreshed.accessToken;
        }
      } catch {
        accessToken = getAccessToken();
      }
    }

    const generation = getTokenState().generation;
    clearSession(generation);
    set({
      user: null,
      status: 'unauthenticated',
      error: null,
      accessDenied: null,
    });
    try {
      await authService.logout(accessToken);
    } catch {
      // Local credentials are already discarded. A failed revocation must not
      // restore them or leave the dashboard on a protected page.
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

function isTerminalAuthFailure(error: ApiError): boolean {
  return error.code === 'ACCOUNT_REMOVED'
    || error.code === 'FORBIDDEN'
    || error.code === 'INVALID_RESPONSE'
    || error.status === 401
    || error.status === 403;
}

setAuthUserUpdateHandler((user) => {
  if (!user || user.role !== 'admin') return false;

  const state = useAuthStore.getState();
  // A logged-out dashboard must not be signed back in by a late refresh.
  if (state.status === 'unauthenticated') return false;
  if (state.user && state.user.id !== user.id) return false;

  useAuthStore.setState({ user });
  return true;
});
