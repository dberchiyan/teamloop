import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { ERROR_CODES } from '@teamloop/contracts';

const rootDir = resolve(import.meta.dirname, '..');
const errorsPath = join(rootDir, 'src', 'locales', 'en', 'errors.json');
const errorsJson = JSON.parse(readFileSync(errorsPath, 'utf8')) as Record<string, string>;

const missingCodes = ERROR_CODES.filter((code) => !errorsJson[code]);
if (missingCodes.length > 0) {
  console.error(`Missing frontend error messages for ErrorCodes: ${missingCodes.join(', ')}`);
  process.exit(1);
}

console.log(`Frontend i18n check passed (${ERROR_CODES.length} ErrorCodes covered).`);
