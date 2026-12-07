import '@hono/zod-openapi';

import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { createApp } from '../src/app.js';
import { loadConfig } from '../src/common/config/env.js';
import { buildOpenApiDocument } from '../src/openapi.js';

const rootDir = resolve(import.meta.dirname, '..');
const outFile = join(rootDir, 'openapi.json');

const config = loadConfig();
const { app, catalog, pool, scheduler } = createApp(config);

try {
  const doc = buildOpenApiDocument(app, catalog);
  const expected = `${JSON.stringify(doc, null, 2)}\n`;
  const mode = process.argv[2] ?? 'check';

  if (mode === 'generate') {
    writeFileSync(outFile, expected, 'utf8');
    console.log('Generated backend/openapi.json.');
  } else {
    const actual = readFileSync(outFile, 'utf8');
    if (actual !== expected) {
      console.error('openapi.json is out of date. Run: npm run openapi:generate -w backend');
      process.exit(1);
    }
    console.log('openapi.json check passed.');
  }
} finally {
  scheduler.stop();
  await pool.end();
}
