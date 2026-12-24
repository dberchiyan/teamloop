import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { loadConfig } from '../src/common/config/env.js';
import { createPgPool } from '../src/common/db/pool.js';

const rootDir = resolve(import.meta.dirname, '..');
const migrationsDir = join(rootDir, 'src', 'db', 'migrations');

const listMigrationFolders = (): string[] =>
  readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

const parseNameArg = (argv: readonly string[]): string | undefined => {
  const flagIndex = argv.indexOf('--name');
  if (flagIndex >= 0 && argv[flagIndex + 1]) {
    return argv[flagIndex + 1];
  }
  return argv[3];
};

const runCreate = (rawName: string | undefined): void => {
  if (!rawName || !/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(rawName)) {
    console.error('Usage: npm run db:migrate:create -w backend -- --name <module>_<desc> (snake_case)');
    process.exit(1);
  }
  const existing = listMigrationFolders();
  const maxPrefix = existing.reduce((max, folder) => {
    const num = Number.parseInt(folder.slice(0, 4), 10);
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 0);
  const nextPrefix = String(maxPrefix + 1).padStart(4, '0');
  const folderName = `${nextPrefix}_${rawName}`;
  const folderPath = join(migrationsDir, folderName);
  mkdirSync(folderPath, { recursive: false });
  writeFileSync(join(folderPath, 'up.sql'), '\n', 'utf8');
  writeFileSync(join(folderPath, 'down.sql'), '\n', 'utf8');
  console.log(`Created migration scaffold: src/db/migrations/${folderName}/{up.sql,down.sql}`);
};

const command = process.argv[2] ?? 'status';
if (command === 'create') {
  runCreate(parseNameArg(process.argv));
  process.exit(0);
}

const config = loadConfig();
const pool = createPgPool(config);

const ensureMigrationsTable = async (): Promise<void> => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name VARCHAR(255) CONSTRAINT pk_schema_migrations PRIMARY KEY,
      applied_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW()
    )
  `);
};

const getAppliedMigrations = async (): Promise<Set<string>> => {
  const res = await pool.query<{ name: string }>('SELECT name FROM schema_migrations ORDER BY name ASC');
  return new Set(res.rows.map((row) => row.name));
};

const runUp = async (): Promise<void> => {
  await ensureMigrationsTable();
  const applied = await getAppliedMigrations();
  const folders = listMigrationFolders();

  for (const folder of folders) {
    if (applied.has(folder)) {
      continue;
    }
    const sqlPath = join(migrationsDir, folder, 'up.sql');
    const sqlText = readFileSync(sqlPath, 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sqlText);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [folder]);
      await client.query('COMMIT');
      console.log(`Applied migration: ${folder}`);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
  console.log('Migrations up to date.');
};

const runDown = async (target: string | undefined): Promise<void> => {
  await ensureMigrationsTable();
  if (!target) {
    console.error('Specify migration folder name to roll back.');
    process.exit(1);
  }
  const sqlPath = join(migrationsDir, target, 'down.sql');
  const sqlText = readFileSync(sqlPath, 'utf8');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sqlText);
    await client.query('DELETE FROM schema_migrations WHERE name = $1', [target]);
    await client.query('COMMIT');
    console.log(`Rolled back migration: ${target}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const runStatus = async (): Promise<void> => {
  await ensureMigrationsTable();
  const applied = await getAppliedMigrations();
  for (const folder of listMigrationFolders()) {
    console.log(`[${applied.has(folder) ? 'x' : ' '}] ${folder}`);
  }
};

const runCheck = async (): Promise<void> => {
  if (!config.DB_NAME.toLowerCase().includes('test')) {
    console.error(`Refusing to run db:check on non-test database "${config.DB_NAME}".`);
    process.exit(1);
  }
  await runUp();
  const applied = [...(await getAppliedMigrations())].sort().reverse();
  for (const folder of applied) {
    await runDown(folder);
  }
  await runUp();
  console.log('Migration up/down/up check passed.');
};

try {
  if (command === 'up') {
    await runUp();
  } else if (command === 'down') {
    await runDown(process.argv[3]);
  } else if (command === 'check') {
    await runCheck();
  } else {
    await runStatus();
  }
} finally {
  await pool.end();
}
