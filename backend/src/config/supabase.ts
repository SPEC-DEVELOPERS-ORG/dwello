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
 * Supabase client with the anon key for user auth flows (sign up, sign in, refresh).
 * A new client per call, so no session state is ever shared between requests.
 */
export const getSupabaseAuthClient = (): SupabaseClient => {
  assertConfigured();
  return createClient(env.supabase.url, env.supabase.anonKey, serverClientOptions);
};
