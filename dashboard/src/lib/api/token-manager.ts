import type { AuthSession } from '../../types/admin.ts';

export interface TokenState {
  generation: number;
  session: AuthSession | null;
}

/**
 * The auth API returns bearer tokens in the response body (no cookie session).
 * They are stored so a reload can restore or refresh the session.
 */
const STORAGE_KEY = 'dwello.dashboard.session';

let generation = 0;
let session: AuthSession | null = null;
let authFailureHandler: ((error: Error) => void) | null = null;

export function isAuthSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AuthSession>;
  return typeof candidate.accessToken === 'string'
    && candidate.accessToken.length > 0
    && typeof candidate.refreshToken === 'string'
    && candidate.refreshToken.length > 0
    && typeof candidate.expiresAt === 'number'
    && Number.isFinite(candidate.expiresAt)
    && candidate.tokenType === 'bearer';
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function readStoredSession(): AuthSession | null {
  const store = storage();
  if (!store) return null;

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isAuthSession(parsed)) return parsed;
  } catch {
    // Corrupt storage is cleared below.
  }

  try {
    store.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures; the in-memory session stays empty.
  }
  return null;
}

function writeStoredSession(next: AuthSession | null): void {
  const store = storage();
  if (!store) return;

  try {
    if (!next) store.removeItem(STORAGE_KEY);
    else store.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // A private-mode or quota failure still leaves the memory session usable.
  }
}

session = readStoredSession();

export function getTokenState(): TokenState {
  return { generation, session: session ? { ...session } : null };
}

export function getAccessToken(): string | null {
  return session?.accessToken ?? null;
}

export function beginNewSession(): number {
  generation += 1;
  session = null;
  writeStoredSession(null);
  return generation;
}

export function setSession(nextSession: AuthSession, expectedGeneration: number): boolean {
  if (generation !== expectedGeneration) return false;
  if (!isAuthSession(nextSession)) return false;
  session = { ...nextSession };
  writeStoredSession(session);
  return true;
}

export function rotateSession(nextSession: AuthSession, expectedGeneration: number): boolean {
  return setSession(nextSession, expectedGeneration);
}

export function clearSession(expectedGeneration?: number): boolean {
  if (expectedGeneration !== undefined && generation !== expectedGeneration) return false;
  generation += 1;
  session = null;
  writeStoredSession(null);
  return true;
}

export function failSession(expectedGeneration: number, error: Error): boolean {
  if (!session || generation !== expectedGeneration) return false;
  session = null;
  generation += 1;
  writeStoredSession(null);
  authFailureHandler?.(error);
  return true;
}

export function setAuthFailureHandler(handler: ((error: Error) => void) | null): void {
  authFailureHandler = handler;
}
