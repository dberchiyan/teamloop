import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import { join } from 'node:path';

import {
  E2E_BACKEND_PORT,
  E2E_BACKEND_URL,
  E2E_FRONTEND_PORT,
  E2E_FRONTEND_URL,
  E2E_LOGS_DIR,
  loadE2eDatabaseConfig,
  REPO_ROOT_DIR,
} from './config.js';
import { closeDbPool, resetTestDatabaseSchema } from './db.js';

const HEALTH_POLL_INTERVAL_MS = 200;
const SERVER_STARTUP_TIMEOUT_MS = 30_000;
const PROCESS_STOP_TIMEOUT_MS = 5_000;

const sleep = async (ms: number): Promise<void> =>
  new Promise((resolvePromise) => {
    setTimeout(resolvePromise, ms);
  });

const buildBackendEnv = (): NodeJS.ProcessEnv => {
  const db = loadE2eDatabaseConfig();
  return {
    ...process.env,
    APP_ENV: 'dev',
    PORT: String(E2E_BACKEND_PORT),
    CORS_ORIGINS: `${E2E_FRONTEND_URL},http://localhost:${E2E_FRONTEND_PORT}`,
    TRUST_PROXY: 'false',
    COOKIE_SECURE: 'false',
    SESSION_IDLE_TIMEOUT_MINUTES: '30',
    SESSION_ABSOLUTE_TIMEOUT_MINUTES: '720',
    MAX_BODY_BYTES: '1048576',
    DB_HOST: db.host,
    DB_PORT: String(db.port),
    DB_USER: db.user,
    DB_PASSWORD: db.password,
    DB_NAME: db.database,
    DB_SSL: String(db.ssl),
    DB_POOL_MAX: '10',
    DB_QUERY_LOG: 'false',
    LOG_LEVEL: 'info',
  };
};

const spawnLoggedProcess = (
  command: string,
  args: readonly string[],
  options: { readonly cwd: string; readonly env: NodeJS.ProcessEnv; readonly logFile: string },
): ChildProcess => {
  mkdirSync(E2E_LOGS_DIR, { recursive: true });
  const logStream = createWriteStream(options.logFile, { flags: 'w' });
  const child = spawn(command, [...args], {
    cwd: options.cwd,
    env: options.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.pipe(logStream);
  child.stderr.pipe(logStream);
  return child;
};

const stopProcess = async (proc: ChildProcess | undefined): Promise<void> => {
  if (!proc || proc.exitCode !== null) {
    return;
  }
  await new Promise<void>((resolveStop) => {
    const timer = setTimeout(() => {
      proc.kill('SIGKILL');
      resolveStop();
    }, PROCESS_STOP_TIMEOUT_MS);
    proc.once('exit', () => {
      clearTimeout(timer);
      resolveStop();
    });
    proc.kill('SIGTERM');
  });
};

const waitForHttpOk = async (url: string, label: string, proc: ChildProcess): Promise<void> => {
  const deadline = Date.now() + SERVER_STARTUP_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(`${label} exited prematurely with code ${proc.exitCode}. Check ${E2E_LOGS_DIR}.`);
    }
    try {
      const res = await fetch(url);
      if (res.ok) {
        return;
      }
    } catch {
      // Server not yet accepting connections.
    }
    await sleep(HEALTH_POLL_INTERVAL_MS);
  }
  throw new Error(`Timed out waiting for ${label} at ${url}.`);
};

export interface E2eStackHandle {
  readonly stop: () => Promise<void>;
}

/** E2E-1: Reset test DB to committed migrations, build from working tree, and start isolated servers. */
export const startE2eStack = async (options: { readonly startFrontend: boolean }): Promise<E2eStackHandle> => {
  const backendEnv = buildBackendEnv();
  const skipBuild = process.env.E2E_SKIP_BUILD === '1';

  if (!skipBuild) {
    execFileSync('npm', ['run', 'build', '-w', '@teamloop/contracts'], { cwd: REPO_ROOT_DIR, stdio: 'inherit' });
    execFileSync('npm', ['run', 'build', '-w', 'backend'], { cwd: REPO_ROOT_DIR, stdio: 'inherit' });
    if (options.startFrontend) {
      execFileSync('npm', ['run', 'build', '-w', 'frontend'], { cwd: REPO_ROOT_DIR, stdio: 'inherit' });
    }
  }

  await resetTestDatabaseSchema();
  execFileSync('npm', ['run', 'db:migrate:up', '-w', 'backend'], {
    cwd: REPO_ROOT_DIR,
    env: backendEnv,
    stdio: 'inherit',
  });

  let backendProc: ChildProcess | undefined;
  let frontendProc: ChildProcess | undefined;

  const stop = async (): Promise<void> => {
    await stopProcess(frontendProc);
    await stopProcess(backendProc);
    await closeDbPool();
  };

  try {
    backendProc = spawnLoggedProcess('node', [join(REPO_ROOT_DIR, 'backend', 'dist', 'main.js')], {
      cwd: join(REPO_ROOT_DIR, 'backend'),
      env: backendEnv,
      logFile: join(E2E_LOGS_DIR, 'backend.log'),
    });
    await waitForHttpOk(`${E2E_BACKEND_URL}/ready`, 'E2E backend', backendProc);

    if (options.startFrontend) {
      frontendProc = spawnLoggedProcess(
        'npx',
        ['vite', 'preview', '--host', '127.0.0.1', '--port', String(E2E_FRONTEND_PORT), '--strictPort'],
        {
          cwd: join(REPO_ROOT_DIR, 'frontend'),
          env: {
            ...process.env,
            VITE_PREVIEW_API_TARGET: E2E_BACKEND_URL,
          },
          logFile: join(E2E_LOGS_DIR, 'frontend.log'),
        },
      );
      await waitForHttpOk(E2E_FRONTEND_URL, 'E2E frontend preview', frontendProc);
    }

    return { stop };
  } catch (err) {
    await stop();
    throw err;
  }
};
