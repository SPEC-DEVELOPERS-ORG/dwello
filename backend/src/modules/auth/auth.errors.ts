import { isAuthError } from '@supabase/supabase-js';
import { AppError } from '../../shared/errors/AppError.js';

/** Converts Supabase Auth errors into API errors (unknown errors are re-thrown -> 500). */
export const toAppError = (error: unknown): never => {
  if (!isAuthError(error)) throw error;

  switch (error.code) {
    case 'invalid_credentials':
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    case 'email_not_confirmed':
      throw new AppError(403, 'EMAIL_NOT_CONFIRMED', 'Please confirm your email address before logging in');
    case 'user_banned':
      throw AppError.accountRemoved();
    case 'user_already_exists':
    case 'email_exists':
      throw AppError.conflict('An account with this email already exists');
    case 'otp_expired':
      // Supabase uses this code for wrong, used and expired links.
      throw new AppError(400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired. Request a new one.');
    case 'weak_password':
      throw AppError.badRequest('Password is too weak');
    case 'email_address_invalid':
      throw AppError.badRequest('Email address is not valid');
    case 'email_address_not_authorized':
      // Supabase's built-in email service only sends to team members until custom SMTP is set up.
      throw new AppError(400, 'EMAIL_NOT_ALLOWED', 'A confirmation email cannot be sent to this address');
    case 'signup_disabled':
      throw AppError.forbidden('Sign up is currently disabled');
    case 'refresh_token_not_found':
    case 'refresh_token_already_used':
    case 'session_not_found':
    case 'session_expired':
      throw AppError.unauthorized('Session expired, please log in again');
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      throw AppError.tooManyRequests();
    default:
      throw error;
  }
};
