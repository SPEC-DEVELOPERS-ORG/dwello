import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './shared/logger.js';

const app = createApp();

app.listen(env.port, () => {
  logger.info(`dwello-backend listening on http://localhost:${env.port} (${env.nodeEnv})`);
  if (process.env.API_DOCS_ENABLED === 'true' && !env.apiDocsEnabled) {
    logger.warn('Swagger is off: production also needs API_DOCS_PASSWORD');
  }
});
