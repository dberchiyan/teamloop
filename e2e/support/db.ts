import { Pool } from 'pg';

import { loadE2eDatabaseConfig } from './config.js';

let poolInstance: Pool | undefined;

const getPool = (): Pool => {
  if (!poolInstance) {
    const db = loadE2eDatabaseConfig();
    poolInstance = new Pool({
      host: db.host,
      port: db.port,
      user: db.user,
      password: db.password,
      database: db.database,
      ssl: db.ssl ? { rejectUnauthorized: false } : false,
    });
  }
  return poolInstance;
};

/** E2E-1: Wipe the dedicated test database public schema before re-running committed migrations. */
export const resetTestDatabaseSchema = async (): Promise<void> => {
  const pool = getPool();
  await pool.query('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
};

/** E2E-3: Reset rate-limit buckets between spec files so specs stay independent. */
export const resetRateLimits = async (): Promise<void> => {
  const pool = getPool();
  await pool.query('DELETE FROM rate_limits');
};

export const closeDbPool = async (): Promise<void> => {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = undefined;
  }
};
