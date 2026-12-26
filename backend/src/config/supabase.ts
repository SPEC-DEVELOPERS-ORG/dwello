import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '../shared/errors/AppError.js';
import { env } from './env.js';

const serverClientOptions = {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
} as const;

let adminClient: SupabaseClient | null = null;

export const isSupabaseConfigured = (): boolean =>
  Boolean(env.supabase.url && env.supabase.serviceRoleKey && env.supabase.anonKey);

const assertConfigured = () => {
  if (!isSupabaseConfigured()) {
    throw new AppError(
      503,
      'SERVICE_UNAVAILABLE',
      'Supabase is not configured. Set SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY.',
    );
  }
};

/**
 * Server-side Supabase client (service role) for database access and admin auth
 * operations. The service role key must never be exposed to the frontend or dashboard.
 */
export const getSupabase = (): SupabaseClient => {
  assertConfigured();
  adminClient ??= createClient(env.supabase.url, env.supabase.serviceRoleKey, serverClientOptions);
  return adminClient;
};

/**
 * Supabase client for user auth flows (sign up, sign in, refresh).
 * A new client per call, so no session state is ever shared between requests.
 *
 * Supabase limits these per IP address and only sees our server's, so one abuser could use up
 * everyone's limit. With the user's `clientIp` it counts per user. Supabase only accepts that with
 * a secret key (sb_secret_...) and when "IP address forwarding" is on in the project.
 */
export const getSupabaseAuthClient = (clientIp?: string): SupabaseClient => {
  assertConfigured();
  if (clientIp && env.trustProxy > 0 && env.supabase.serviceRoleKey.startsWith('sb_secret_')) {
    return createClient(env.supabase.url, env.supabase.serviceRoleKey, {
      ...serverClientOptions,
      global: { headers: { 'Sb-Forwarded-For': clientIp } },
    });
  }
  return createClient(env.supabase.url, env.supabase.anonKey, serverClientOptions);
};
