import { isAuthSessionMissingError, type Session } from '@supabase/supabase-js';
import { getSupabase, getSupabaseAuthClient } from '../../config/supabase.js';
import { findPhoneUsage, findProfileById, updateIdentity, type UserProfile } from '../../shared/auth/profile.js';
import { AppError } from '../../shared/errors/AppError.js';
import { logger } from '../../shared/logger.js';
import { toAppError } from './auth.errors.js';
import type {
  AuthSession,
  ChangePasswordBody,
  ForgotPasswordBody,
  LoginBody,
  LoginResponse,
  RefreshBody,
  RegisterBody,
  RegisterResponse,
  ResetPasswordBody,
  UpdateProfileBody,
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
  // Supabase already ended the sessions itself, e.g. after a password change.
  if (error && !isAuthSessionMissingError(error)) logger.warn('Failed to revoke session', { reason: error.message });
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

export const register = async (body: RegisterBody, ip?: string): Promise<RegisterResponse> => {
  if (body.phone) {
    const usage = await findPhoneUsage(body.phone);
    if (usage === 'removed') throw AppError.accountRemoved();
    if (usage === 'active') throw AppError.conflict('This phone number is already in use');
  }

  // The database trigger creates the profile from this metadata ('admin' is never accepted).
  const { data, error } = await getSupabaseAuthClient(ip).auth.signUp({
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

export const login = async (body: LoginBody, ip?: string): Promise<LoginResponse> => {
  const { data, error } = await getSupabaseAuthClient(ip).auth.signInWithPassword(body);
  if (error) toAppError(error);
  if (!data.session) throw AppError.unauthorized('Invalid email or password');

  return { user: await requireActiveProfile(data.session), session: toAuthSession(data.session) };
};

export const refresh = async (body: RefreshBody, ip?: string): Promise<LoginResponse> => {
  const { data, error } = await getSupabaseAuthClient(ip).auth.refreshSession({
    refresh_token: body.refreshToken,
  });
  if (error) toAppError(error);
  if (!data.session) throw AppError.unauthorized('Session expired, please log in again');

  return { user: await requireActiveProfile(data.session), session: toAuthSession(data.session) };
};

export const logout = async (accessToken: string): Promise<void> => {
  await revokeSessions(accessToken);
};

export const updateProfile = async (user: UserProfile, body: UpdateProfileBody): Promise<UserProfile> => {
  const fullName = body.fullName !== undefined && body.fullName !== user.fullName ? body.fullName : undefined;
  const phone = body.phone !== undefined && body.phone !== user.phone ? body.phone : undefined;
  // Saving the form without changes must not cost an owner the verified badge.
  if (fullName === undefined && phone === undefined) return user;

  // Also a 409 for a removed account's phone: ACCOUNT_REMOVED would look as if the caller was removed.
  if (phone && (await findPhoneUsage(phone)) !== 'none') {
    throw AppError.conflict('This phone number is already in use');
  }
  await updateIdentity(user.id, { fullName, phone });

  const record = await findProfileById(user.id, user.email);
  if (!record || record.isDeleted) throw AppError.accountRemoved();
  return record.profile;
};

/** Sets the password, logs out every device and starts a new session. */
const replacePassword = async (session: Session, newPassword: string, ip?: string): Promise<LoginResponse> => {
  const { id, email } = session.user;
  const { error } = await getSupabase().auth.admin.updateUserById(id, { password: newPassword });
  if (error) toAppError(error);
  await revokeSessions(session.access_token);
  return login({ email: email ?? '', password: newPassword }, ip);
};

export const changePassword = async (
  user: UserProfile,
  body: ChangePasswordBody,
  ip?: string,
): Promise<LoginResponse> => {
  // A stolen access token alone is not enough to take over the account.
  const { data, error } = await getSupabaseAuthClient(ip).auth.signInWithPassword({
    email: user.email ?? '',
    password: body.currentPassword,
  });
  // Not a 401: clients treat that as an expired session.
  if (error?.code === 'invalid_credentials') {
    throw new AppError(400, 'WRONG_PASSWORD', 'The current password is not correct');
  }
  if (error) toAppError(error);
  if (!data.session) throw AppError.unauthorized();
  return replacePassword(data.session, body.newPassword, ip);
};

/**
 * Asks Supabase to email a reset link. Not awaited, and failures are only logged:
 * neither the answer nor its timing may tell whether an account exists.
 */
export const forgotPassword = (body: ForgotPasswordBody, ip?: string): void => {
  const failed = (reason: unknown) => logger.error('Password reset email failed', { reason });
  getSupabaseAuthClient(ip)
    .auth.resetPasswordForEmail(body.email)
    .then(({ error }) => error && failed(error.code ?? error.message), failed);
};

export const resetPassword = async (body: ResetPasswordBody, ip?: string): Promise<LoginResponse> => {
  // Works once; the link proves the user can read the account's email.
  const { data, error } = await getSupabaseAuthClient(ip).auth.verifyOtp({ token_hash: body.token, type: 'recovery' });
  if (error) toAppError(error);
  if (!data.session) throw AppError.unauthorized();
  await requireActiveProfile(data.session);
  return replacePassword(data.session, body.newPassword, ip);
};
