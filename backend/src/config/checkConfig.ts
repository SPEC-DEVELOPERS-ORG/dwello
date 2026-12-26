import { env } from './env.js';

interface SupabaseConfig {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
}

/** Mistakes that would make every request fail. Never includes the values: they are secrets. */
export const findConfigProblems = ({ url, anonKey, serviceRoleKey }: SupabaseConfig = env.supabase): string[] => {
  const problems: string[] = [];
  if (!url) problems.push('SUPABASE_URL is missing');
  else if (!/^https?:\/\/[^\s/]+\/?$/.test(url)) problems.push('SUPABASE_URL must look like https://your-project-ref.supabase.co');

  if (!anonKey) problems.push('SUPABASE_ANON_KEY is missing');
  if (!serviceRoleKey) problems.push('SUPABASE_SERVICE_ROLE_KEY is missing');
  else if (serviceRoleKey === anonKey || serviceRoleKey.startsWith('sb_publishable_')) {
    problems.push('SUPABASE_SERVICE_ROLE_KEY is a public key; use the secret key');
  }
  return problems;
};
