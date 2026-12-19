import type { Session } from '@supabase/supabase-js';
import { getSupabase, getSupabaseAuthClient } from '../../config/supabase.js';
import { findPhoneUsage, findProfileById, type UserProfile } from '../../shared/auth/profile.js';
import { AppError } from '../../shared/errors/AppError.js';
import { toAppError } from './auth.errors.js';
import type {
  AuthSession,
  LoginBody,
  LoginResponse,
  RefreshBody,
  RegisterBody,
  RegisterResponse,
} from './auth.schemas.js';

const toAuthSession = (session: Session): AuthSession => ({
  accessToken: session.access_token,
  refreshToken: session.refresh_token,
  expiresAt: session.expires_at ?? Math.floor(Date.now() / 1000) + session.expires_in,
  tokenType: 'bearer',
});

/** Revokes all sessions of a token's user (best effort). */
const revokeSessions = async (accessToken: string) => {
  const { error } = await getSupabase().auth.admin.signOut(accessToken, 'global');
  if (error) console.warn('Failed to revoke session:', error.message);
};

/**
 * Loads the profile for a freshly issued session. Removed accounts never get tokens:
 * their new session is revoked and the request is rejected.
 */
const requireActiveProfile = async (session: Session): Promise<UserProfile> => {
  const record = await findProfileById(session.user.id, session.user.email ?? null);
  if (!record || record.isDeleted) {
    await revokeSessions(session.access_token);
    if (!record) throw AppError.unauthorized('User profile not found');
    throw AppError.accountRemoved();
  }
  return record.profile;
};

export const register = async (body: RegisterBody): Promise<RegisterResponse> => {
  if (body.phone) {
    const usage = await findPhoneUsage(body.phone);
    if (usage === 'removed') throw AppError.accountRemoved();
    if (usage === 'active') throw AppError.conflict('This phone number is already in use');
  }

  // The database trigger creates the profile from this metadata ('admin' is never accepted).
  const { data, error } = await getSupabaseAuthClient().auth.signUp({
    email: body.email,
    password: body.password,
    options: { data: { full_name: body.fullName, phone: body.phone, role: body.role } },
  });
  if (error) toAppError(error);

  // Email confirmation enabled: no session until the user confirms their email.
  if (!data.session) {
    return { emailConfirmationRequired: true, user: null, session: null };
  }

  return {
    emailConfirmationRequired: false,
    user: await requireActiveProfile(data.session),
    session: toAuthSession(data.session),
  };
};

export const login = async (body: LoginBody): Promise<LoginResponse> => {
  const { data, error } = await getSupabaseAuthClient().auth.signInWithPassword(body);
  if (error) toAppError(error);
  if (!data.session) throw AppError.unauthorized('Invalid email or password');

  return { user: await requireActiveProfile(data.session), session: toAuthSession(data.session) };
};

export const refresh = async (body: RefreshBody): Promise<LoginResponse> => {
  const { data, error } = await getSupabaseAuthClient().auth.refreshSession({
    refresh_token: body.refreshToken,
  });
  if (error) toAppError(error);
  if (!data.session) throw AppError.unauthorized('Session expired, please log in again');

  return { user: await requireActiveProfile(data.session), session: toAuthSession(data.session) };
};

export const logout = async (accessToken: string): Promise<void> => {
  await revokeSessions(accessToken);
};
