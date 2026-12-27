import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV ?? 'development';

const parsePort = (value: string | undefined, fallback: number): number => {
  const port = Number(value);
  return Number.isInteger(port) && port > 0 ? port : fallback;
};

const parseCount = (value: string | undefined): number => {
  const count = Number(value);
  return Number.isInteger(count) && count > 0 ? count : 0;
};

const apiDocsPassword = process.env.API_DOCS_PASSWORD ?? '';

export const env = {
  nodeEnv,
  port: parsePort(process.env.PORT, 4000),
  // Number of proxies in front of the server (1 on most hosts). Too high lets clients fake their IP address.
  trustProxy: parseCount(process.env.TRUST_PROXY),
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://localhost:5174')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, '')) // browsers send origins without a trailing slash
    .filter(Boolean),
  // Swagger UI at /api/docs. On by default outside production; in production it also needs a password.
  apiDocsEnabled:
    nodeEnv === 'production'
      ? process.env.API_DOCS_ENABLED === 'true' && apiDocsPassword !== ''
      : process.env.API_DOCS_ENABLED !== 'false',
  apiDocsPassword,
  supabase: {
    url: process.env.SUPABASE_URL ?? '',
    anonKey: process.env.SUPABASE_ANON_KEY ?? '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  },
} as const;

export const isProduction = env.nodeEnv === 'production';
