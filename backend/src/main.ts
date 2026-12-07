import { serve } from '@hono/node-server';

import { createApp } from './app.js';
import { loadConfig } from './common/config/env.js';

const REQUEST_TIMEOUT_MS = 30_000;
const HEADERS_TIMEOUT_MS = 10_000;
const KEEP_ALIVE_TIMEOUT_MS = 65_000;

const config = loadConfig();
const { app, pool, logger, scheduler } = createApp(config);

const server = serve(
  {
    fetch: app.fetch,
    port: config.PORT,
  },
  (info) => {
    logger.info({ port: info.port, env: config.APP_ENV }, 'Teamloop backend listening');
  },
);

// PLAT-7: Bounded Node HTTP server timeouts.
if ('requestTimeout' in server) {
  server.requestTimeout = REQUEST_TIMEOUT_MS;
  server.headersTimeout = HEADERS_TIMEOUT_MS;
  server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS;
}

let isShuttingDown = false;

const shutdown = (signal: string): void => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  logger.info({ signal }, 'Shutting down gracefully');
  scheduler.stop();
  server.close(() => {
    void pool.end().finally(() => {
      process.exit(0);
    });
  });
};

process.on('SIGINT', () => {
  shutdown('SIGINT');
});
process.on('SIGTERM', () => {
  shutdown('SIGTERM');
});

// CORE-36: Log unhandled rejections/exceptions and exit so orchestrator restarts cleanly.
process.on('unhandledRejection', (err) => {
  logger.error({ err }, 'Unhandled promise rejection');
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Uncaught exception');
  process.exit(1);
});
