import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV ?? 'development';

const parsePort = (value: string | undefined, fallback: number): number => {
  const port = Number(value);
  return Number.isInteger(port) && port > 0 ? port : fallback;
};

export const env = {
  nodeEnv,
  port: parsePort(process.env.PORT, 4000),
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://localhost:5174')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  // Swagger UI at /api/docs. Enabled by default outside production.
  apiDocsEnabled: process.env.API_DOCS_ENABLED
    ? process.env.API_DOCS_ENABLED === 'true'
    : nodeEnv !== 'production',
  supabase: {
    url: process.env.SUPABASE_URL ?? '',
    anonKey: process.env.SUPABASE_ANON_KEY ?? '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  },
} as const;

export const isProduction = env.nodeEnv === 'production';
