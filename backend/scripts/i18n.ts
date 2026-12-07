import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

type JsonObject = { [key: string]: string | JsonObject };

const collectKeys = (prefix: string, node: JsonObject, keys: string[]): void => {
  for (const [key, value] of Object.entries(node)) {
    const full = `${prefix}.${key}`;
    if (typeof value === 'string') {
      keys.push(full);
    } else {
      collectKeys(full, value, keys);
    }
  }
};

const rootDir = resolve(import.meta.dirname, '..');
const enDir = join(rootDir, 'src', 'i18n', 'en');
const outFile = join(rootDir, 'src', 'common', 'i18n', 'keys.generated.ts');

const keys: string[] = [];
for (const file of readdirSync(enDir).sort()) {
  if (!file.endsWith('.json')) {
    continue;
  }
  const ns = file.replace(/\.json$/, '');
  const parsed = JSON.parse(readFileSync(join(enDir, file), 'utf8')) as JsonObject;
  collectKeys(ns, parsed, keys);
}
keys.sort();

const expected = `export type I18nKey =\n${keys.map((k) => `  | '${k}'`).join('\n')};\n`;
const mode = process.argv[2] ?? 'check';

if (mode === 'generate') {
  writeFileSync(outFile, expected, 'utf8');
  console.log(`Generated ${keys.length} i18n keys.`);
} else {
  const actual = readFileSync(outFile, 'utf8');
  if (actual !== expected) {
    console.error('i18n keys are out of date. Run: npm run i18n:generate -w backend');
    process.exit(1);
  }
  console.log(`i18n check passed (${keys.length} keys).`);
}
