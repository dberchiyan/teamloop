import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import type { Logger } from 'pino';

import { dbSchema } from '../../db/schema/index.js';
import type { AppConfig } from '../config/env.js';

const CONNECTION_TIMEOUT_MS = 5_000;
const STATEMENT_TIMEOUT_MS = 15_000;
const IDLE_TIMEOUT_MS = 30_000;

export type AppDatabase = NodePgDatabase<typeof dbSchema>;

/** PLAT-5: Single shared pg.Pool with bounded timeouts and pool size. */
export const createPgPool = (config: AppConfig): Pool =>
  new Pool({
    host: config.DB_HOST,
    port: config.DB_PORT,
    user: config.DB_USER,
    password: config.DB_PASSWORD,
    database: config.DB_NAME,
    ssl: config.DB_SSL ? { rejectUnauthorized: false } : false,
    max: config.DB_POOL_MAX,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    statement_timeout: STATEMENT_TIMEOUT_MS,
    idleTimeoutMillis: IDLE_TIMEOUT_MS,
  });

/** DATA-9: Drizzle ORM instance bound to the shared pg.Pool. */
export const createDrizzleDb = (pool: Pool, config: AppConfig, logger: Logger): AppDatabase =>
  drizzle(pool, {
    schema: dbSchema,
    logger: config.DB_QUERY_LOG
      ? {
          logQuery: (query: string) => {
            logger.debug({ query }, 'SQL query');
          },
        }
      : false,
  });
