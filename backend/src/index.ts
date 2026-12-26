import { createApp } from './app.js';
import { findConfigProblems } from './config/checkConfig.js';
import { env, isProduction } from './config/env.js';
import { errorFields, logger } from './shared/logger.js';
import { closeGracefully } from './shared/shutdown.js';

/** Hosts kill the process some time after asking it to stop (Render: 30 seconds). */
const SHUTDOWN_TIMEOUT_MS = 25_000;

const start = () => {
  const server = createApp().listen(env.port, (error) => {
    if (error) {
      logger.error('Could not start the server', errorFields(error));
      process.exit(1);
    }
    logger.info(`dwello-backend listening on http://localhost:${env.port} (${env.nodeEnv})`);
    if (process.env.API_DOCS_ENABLED === 'true' && !env.apiDocsEnabled) {
      logger.warn('Swagger is off: production also needs API_DOCS_PASSWORD');
    }
  });

  // Longer than the host's proxy keeps connections, or it sends requests to one we just closed (random 502s).
  server.keepAliveTimeout = 120_000;
  server.headersTimeout = 125_000;

  let stopping = false;
  const stop = async (signal: string) => {
    if (stopping) return;
    stopping = true;
    logger.info(`${signal} received, finishing open requests`);
    const finished = await closeGracefully(server, SHUTDOWN_TIMEOUT_MS);
    logger[finished ? 'info' : 'warn'](finished ? 'Server stopped' : 'Server stopped before every request finished');
    process.exit(0);
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
};

// A deployment with broken settings must fail, so the host keeps the previous version online.
// Locally the server still starts: /health and Swagger work without Supabase.
const problems = findConfigProblems();
for (const problem of problems) logger[isProduction ? 'error' : 'warn'](problem);
if (isProduction && problems.length > 0) process.exitCode = 1;
else start();
