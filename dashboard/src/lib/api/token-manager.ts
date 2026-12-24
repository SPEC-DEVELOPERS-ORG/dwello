import type { AuthSession } from '../../types/admin.ts';

export interface TokenState {
  generation: number;
  session: AuthSession | null;
}

let generation = 0;
let session: AuthSession | null = null;
let authFailureHandler: ((error: Error) => void) | null = null;

export function getTokenState(): TokenState {
  return { generation, session: session ? { ...session } : null };
}

export function getAccessToken(): string | null {
  return session?.accessToken ?? null;
}

export function beginNewSession(): number {
  generation += 1;
  session = null;
  return generation;
}

export function setSession(nextSession: AuthSession, expectedGeneration: number): boolean {
  if (generation !== expectedGeneration) return false;
  session = { ...nextSession };
  return true;
}

export function rotateSession(nextSession: AuthSession, expectedGeneration: number): boolean {
  return setSession(nextSession, expectedGeneration);
}

export function clearSession(expectedGeneration?: number): boolean {
  if (expectedGeneration !== undefined && generation !== expectedGeneration) return false;
  generation += 1;
  session = null;
  return true;
}

export function failSession(expectedGeneration: number, error: Error): boolean {
  if (!session || generation !== expectedGeneration) return false;
  session = null;
  generation += 1;
  authFailureHandler?.(error);
  return true;
}

export function setAuthFailureHandler(handler: ((error: Error) => void) | null): void {
  authFailureHandler = handler;
}
