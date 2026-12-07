import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const rootDir = resolve(import.meta.dirname, '..');
const currentFile = join(rootDir, 'src', 'shared', 'types', 'api.ts');
const openApiFile = resolve(rootDir, '..', 'backend', 'openapi.json');
const tempDir = mkdtempSync(join(tmpdir(), 'teamloop-api-check-'));
const generatedFile = join(tempDir, 'api.ts');

try {
  execFileSync('npx', ['openapi-typescript', openApiFile, '-o', generatedFile], {
    cwd: rootDir,
    stdio: 'pipe',
  });
  const actual = readFileSync(currentFile, 'utf8');
  const expected = readFileSync(generatedFile, 'utf8');
  if (actual !== expected) {
    console.error(
      'Frontend API types are out of sync with backend/openapi.json. Run: npm run generate:api -w frontend',
    );
    process.exit(1);
  }
  console.log('Frontend API types match backend/openapi.json.');
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
