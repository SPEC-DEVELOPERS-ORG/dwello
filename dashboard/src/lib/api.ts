import type { AuthSession, LoginResponse, StandardApiError } from '../types/admin.ts';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1'
).replace(/\/$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let accessToken: string | null = null;
let refreshToken: string | null = null;
let refreshPromise: Promise<LoginResponse> | null = null;
let authFailureHandler: (() => void) | null = null;

export function setInMemorySession(session: AuthSession | null) {
  accessToken = session?.accessToken ?? null;
  refreshToken = session?.refreshToken ?? null;
}

export function clearInMemorySession() {
  setInMemorySession(null);
}

export function setAuthFailureHandler(handler: (() => void) | null) {
  authFailureHandler = handler;
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  if (!text) return undefined as T;

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'The server returned an invalid response.');
  }

  if (!response.ok) {
    const standard = body as { error?: StandardApiError };
    if (standard.error) {
      throw new ApiError(
        response.status,
        standard.error.code,
        standard.error.message,
        standard.error.details,
      );
    }
    throw new ApiError(response.status, 'REQUEST_FAILED', 'The request could not be completed.');
  }
  return body as T;
}

async function refreshSession(): Promise<LoginResponse> {
  if (!refreshToken) throw new ApiError(401, 'UNAUTHORIZED', 'Authentication is required.');
  if (refreshPromise) return refreshPromise;

  const token = refreshToken;
  refreshPromise = (async () => {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: token }),
    });
    const result = await parseResponse<LoginResponse>(response);
    setInMemorySession(result.session);
    return result;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

interface ApiFetchOptions extends Omit<RequestInit, 'headers'> {
  authenticated?: boolean;
  headers?: HeadersInit;
  retryAfterRefresh?: boolean;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { authenticated = false, retryAfterRefresh = true, headers, ...init } = options;
  const requestHeaders = new Headers(headers);
  if (init.body !== undefined && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (authenticated && accessToken) {
    requestHeaders.set('Authorization', `Bearer ${accessToken}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers: requestHeaders });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Unable to reach the Dwello server.');
  }

  if (
    response.status === 401 &&
    authenticated &&
    retryAfterRefresh &&
    refreshToken
  ) {
    try {
      await refreshSession();
      return apiFetch<T>(path, { ...options, authenticated, retryAfterRefresh: false });
    } catch (error) {
      clearInMemorySession();
      authFailureHandler?.();
      throw error;
    }
  }

  return parseResponse<T>(response);
}

