import pino, { type Logger } from 'pino';

import type { AppConfig } from '../config/env.js';
import { getRequestContext } from '../context/request-context.js';

const REDACT_PATHS = [
  'req.headers.cookie',
  'req.headers.authorization',
  '*.password',
  '*.passwordHash',
  '*.temporaryPassword',
  '*.token',
];

/** OBS-1: Create structured pino logger with redaction and automatic request traceId mixin. */
export const createLogger = (config: AppConfig): Logger =>
  pino({
    level: config.LOG_LEVEL,
    redact: REDACT_PATHS,
    mixin: () => {
      const ctx = getRequestContext();
      return ctx ? { traceId: ctx.traceId } : {};
    },
  });
