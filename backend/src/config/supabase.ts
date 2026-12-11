import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env.js';

let client: SupabaseClient | null = null;

export const isSupabaseConfigured = (): boolean =>
  Boolean(env.supabase.url && env.supabase.serviceRoleKey);

/**
 * Server-side Supabase client (service role). Only ever used inside the backend —
 * the service role key must never be exposed to the frontend or dashboard.
 */
export const getSupabase = (): SupabaseClient => {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  }
  client ??= createClient(env.supabase.url, env.supabase.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return client;
};
