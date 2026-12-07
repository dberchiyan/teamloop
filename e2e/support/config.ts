import { resolve } from 'node:path';

export const E2E_ROOT_DIR = resolve(import.meta.dirname, '..');
export const REPO_ROOT_DIR = resolve(E2E_ROOT_DIR, '..');
export const E2E_LOGS_DIR = resolve(E2E_ROOT_DIR, 'test-results', 'logs');

export const E2E_BACKEND_PORT = Number(process.env.E2E_BACKEND_PORT ?? '3100');
export const E2E_FRONTEND_PORT = Number(process.env.E2E_FRONTEND_PORT ?? '4173');

export const E2E_BACKEND_URL = `http://127.0.0.1:${E2E_BACKEND_PORT}`;
export const E2E_FRONTEND_URL = `http://127.0.0.1:${E2E_FRONTEND_PORT}`;

const DEFAULT_E2E_DATABASE_URL = 'postgresql://teamloop:teamloop_ci_password@127.0.0.1:5438/teamloop_test';
const DEFAULT_PG_PORT = 5432;

export interface E2eDatabaseConfig {
  readonly connectionString: string;
  readonly host: string;
  readonly port: number;
  readonly user: string;
  readonly password: string;
  readonly database: string;
  readonly ssl: boolean;
}

/** E2E-1: Parse E2E_DATABASE_URL and hard-fail unless the database name contains "test". */
export const loadE2eDatabaseConfig = (): E2eDatabaseConfig => {
  const connectionString = process.env.E2E_DATABASE_URL?.trim() || DEFAULT_E2E_DATABASE_URL;
  const parsed = new URL(connectionString);
  const database = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));

  if (!database.toLowerCase().includes('test')) {
    throw new Error(`E2E-1 violation: E2E database name "${database}" must contain "test".`);
  }

  const sslParam = parsed.searchParams.get('sslmode');
  const ssl = sslParam !== null && sslParam !== 'disable' && sslParam !== 'false';

  return {
    connectionString,
    host: parsed.hostname || '127.0.0.1',
    port: parsed.port ? Number(parsed.port) : DEFAULT_PG_PORT,
    user: decodeURIComponent(parsed.username || 'teamloop'),
    password: decodeURIComponent(parsed.password || 'teamloop_ci_password'),
    database,
    ssl,
  };
};
