import { env, isProduction } from '../config/env.js';

type Level = 'info' | 'warn' | 'error';
type Fields = Record<string, unknown>;

/** One JSON object per line in production (searchable in the host's log viewer), readable text elsewhere. */
export const formatLog = (level: Level, message: string, fields: Fields, json: boolean): string => {
  if (json) return JSON.stringify({ time: new Date().toISOString(), level, message, ...fields });
  const { stack, ...rest } = fields;
  const details = Object.keys(rest).length > 0 ? ` ${JSON.stringify(rest)}` : '';
  return `${level.toUpperCase()} ${message}${details}${typeof stack === 'string' ? `\n${stack}` : ''}`;
};

const write = (level: Level) => (message: string, fields: Fields = {}) => {
  if (env.nodeEnv === 'test') return;
  console[level](formatLog(level, message, fields, isProduction));
};

/** Never log passwords, tokens, emails, phone numbers or request bodies. */
export const logger = { info: write('info'), warn: write('warn'), error: write('error') };

/** The parts of an error that are safe to log: database `details` can contain personal data. */
export const errorFields = (error: unknown): Fields => {
  if (!(error instanceof Error)) {
    const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
    return { code, reason: message ?? String(error) };
  }
  const cause = error.cause as { code?: unknown } | undefined;
  return { code: (error as { code?: unknown }).code ?? cause?.code, reason: error.message, stack: error.stack };
};
