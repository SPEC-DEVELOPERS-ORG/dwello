import axios, {
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import type { AuthSession, AuthUserProfile, LoginResponse } from '../../types/admin.ts';
import { ApiError, normalizeApiError } from './api-errors.ts';
import { failSession, getTokenState, isAuthSession, rotateSession } from './token-manager.ts';

declare module 'axios' {
  interface AxiosRequestConfig {
    authRequired?: boolean;
    skipAuthRefresh?: boolean;
    _retry?: boolean;
    _sessionGeneration?: number;
    _accessTokenUsed?: string;
  }

  interface InternalAxiosRequestConfig {
    authRequired?: boolean;
    skipAuthRefresh?: boolean;
    _retry?: boolean;
    _sessionGeneration?: number;
    _accessTokenUsed?: string;
  }
}

interface RefreshFlight {
  generation: number;
  promise?: Promise<AuthSession>;
}

let refreshFlight: RefreshFlight | null = null;
let authUserUpdateHandler: ((user: AuthUserProfile) => boolean) | null = null;

export function setAuthUserUpdateHandler(
  handler: ((user: AuthUserProfile) => boolean) | null,
): void {
  authUserUpdateHandler = handler;
}

function sessionChangedError(): ApiError {
  return new ApiError(401, 'SESSION_CHANGED', 'Authentication changed while the request was in progress.');
}

function isInvalidRefreshError(error: Error): boolean {
  return error instanceof ApiError && (
    (error.status === 401 && error.code === 'UNAUTHORIZED') ||
    (error.status === 403 && error.code === 'ACCOUNT_REMOVED')
  );
}

async function refreshSession(
  client: AxiosInstance,
  expectedGeneration: number,
): Promise<AuthSession> {
  const current = getTokenState();
  if (current.generation !== expectedGeneration || !current.session) {
    throw sessionChangedError();
  }
  const refreshToken = current.session.refreshToken;

  if (refreshFlight?.generation === expectedGeneration && refreshFlight.promise) {
    return refreshFlight.promise;
  }

  const flight: RefreshFlight = { generation: expectedGeneration };
  const promise = (async () => {
    try {
      const response = await client.post<LoginResponse>(
        '/auth/refresh',
        { refreshToken },
        { authRequired: false, skipAuthRefresh: true },
      );

      if (getTokenState().generation !== expectedGeneration) throw sessionChangedError();

      const nextSession = response.data?.session;
      if (!isAuthSession(nextSession) || nextSession.expiresAt <= Math.floor(Date.now() / 1000)) {
        const error = new ApiError(
          401,
          'UNAUTHORIZED',
          'Session expired, please log in again.',
        );
        failSession(expectedGeneration, error);
        throw error;
      }

      if (!response.data?.user || !authUserUpdateHandler?.(response.data.user)) {
        const error = new ApiError(
          403,
          'FORBIDDEN',
          'This account does not have administrator access.',
        );
        failSession(expectedGeneration, error);
        throw error;
      }

      if (!rotateSession(nextSession, expectedGeneration)) throw sessionChangedError();
      return nextSession;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (isInvalidRefreshError(normalized)) failSession(expectedGeneration, normalized);
      throw normalized;
    } finally {
      if (refreshFlight === flight) refreshFlight = null;
    }
  })();

  flight.promise = promise;
  refreshFlight = flight;
  return promise;
}

/** Joins the in-flight refresh for the current session, if one exists. */
export function refreshStoredSession(client: AxiosInstance): Promise<AuthSession> {
  return refreshSession(client, getTokenState().generation);
}

function setAuthorization(
  config: InternalAxiosRequestConfig,
  accessToken: string,
): void {
  config.headers.Authorization = `Bearer ${accessToken}`;
}

function invalidateForAccountRemoval(
  config: InternalAxiosRequestConfig | undefined,
  error: Error,
): void {
  if (config?._sessionGeneration !== undefined) {
    failSession(config._sessionGeneration, error);
  }
}

export function installAuthInterceptors(client: AxiosInstance): void {
  client.interceptors.request.use(async (config) => {
    if (!config.authRequired || config.skipAuthRefresh) return config;

    let state = getTokenState();
    if (
      state.session &&
      state.session.expiresAt <= Math.floor(Date.now() / 1000) + 30
    ) {
      try {
        await refreshSession(client, state.generation);
      } catch (error) {
        const latest = getTokenState();
        if (latest.generation !== state.generation || !latest.session) throw error;
      }
      state = getTokenState();
    }

    config._sessionGeneration = state.generation;
    if (state.session) {
      config._accessTokenUsed = state.session.accessToken;
      setAuthorization(config, state.session.accessToken);
    }
    return config;
  }, (error: unknown) => Promise.reject(normalizeApiError(error)));

  client.interceptors.response.use(
    (response) => response,
    async (error: unknown) => {
      const normalized = normalizeApiError(error);
      if (!axios.isAxiosError(error) || !error.config) {
        return Promise.reject(normalized);
      }

      const config = error.config as InternalAxiosRequestConfig;
      const status = error.response?.status;
      if (
        status === 403 &&
        normalized instanceof ApiError &&
        normalized.code === 'ACCOUNT_REMOVED' &&
        config.authRequired
      ) {
        invalidateForAccountRemoval(config, normalized);
        return Promise.reject(normalized);
      }

      if (
        status !== 401 ||
        !config.authRequired ||
        config.skipAuthRefresh ||
        config._retry
      ) {
        return Promise.reject(normalized);
      }

      const state = getTokenState();
      if (
        config._sessionGeneration === undefined ||
        config._sessionGeneration !== state.generation ||
        !state.session
      ) {
        return Promise.reject(state.generation === config._sessionGeneration
          ? normalized
          : sessionChangedError());
      }

      if (config._accessTokenUsed !== state.session.accessToken) {
        config._retry = true;
        config._sessionGeneration = state.generation;
        config._accessTokenUsed = state.session.accessToken;
        setAuthorization(config, state.session.accessToken);
        return client.request(config);
      }

      try {
        const session = await refreshSession(client, state.generation);
        const latest = getTokenState();
        if (latest.generation !== state.generation || !latest.session) {
          throw sessionChangedError();
        }

        config._retry = true;
        config._sessionGeneration = latest.generation;
        config._accessTokenUsed = session.accessToken;
        setAuthorization(config, session.accessToken);
        return client.request(config);
      } catch (refreshError) {
        return Promise.reject(normalizeApiError(refreshError));
      }
    },
  );
}
