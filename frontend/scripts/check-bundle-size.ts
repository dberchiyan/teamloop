import { appendFileSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const ENTRY_BUDGET_KB = 200;
const FIRST_LOAD_BUDGET_KB = 280;
const BYTES_PER_KB = 1024;
const BAR_WIDTH = 12;
const PERCENT_SCALE = 100;

const renderBar = (value: number, limit: number): string => {
  const ratio = Math.max(0, Math.min(1, value / limit));
  const filled = Math.round(ratio * BAR_WIDTH);
  return `${'█'.repeat(filled)}${'░'.repeat(BAR_WIDTH - filled)}`;
};

const distDir = resolve(import.meta.dirname, '..', 'dist');
const html = readFileSync(join(distDir, 'index.html'), 'utf8');

const assetPaths = new Set<string>();
for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
  const path = match[1];
  if (path) {
    assetPaths.add(path);
  }
}

let entryGzipBytes = 0;
let firstLoadGzipBytes = 0;

for (const asset of assetPaths) {
  const fullPath = join(distDir, asset.replace(/^\//, ''));
  const gzipBytes = gzipSync(readFileSync(fullPath)).byteLength;
  firstLoadGzipBytes += gzipBytes;
  if (asset.includes('/index-') && asset.endsWith('.js')) {
    entryGzipBytes += gzipBytes;
  }
}

const entryKb = Number((entryGzipBytes / BYTES_PER_KB).toFixed(1));
const firstLoadKb = Number((firstLoadGzipBytes / BYTES_PER_KB).toFixed(1));

console.log(
  `Bundle budget: entry=${entryKb} KB (limit ${ENTRY_BUDGET_KB} KB), firstLoad=${firstLoadKb} KB (limit ${FIRST_LOAD_BUDGET_KB} KB)`,
);

const isEntryOk = entryKb <= ENTRY_BUDGET_KB;
const isFirstLoadOk = firstLoadKb <= FIRST_LOAD_BUDGET_KB;
const isAllOk = isEntryOk && isFirstLoadOk;

if (process.env.GITHUB_STEP_SUMMARY) {
  const entryPct = ((entryKb / ENTRY_BUDGET_KB) * PERCENT_SCALE).toFixed(1);
  const firstLoadPct = ((firstLoadKb / FIRST_LOAD_BUDGET_KB) * PERCENT_SCALE).toFixed(1);
  const summary = [
    `## ${isAllOk ? '📦' : '🔴'} Frontend Bundle Budget`,
    '',
    '| Metric | Actual (gzip) | Limit | Usage | Status |',
    '| :--- | :---: | :---: | :--- | :---: |',
    `| Entry JS | \`${entryKb} KB\` | \`${ENTRY_BUDGET_KB} KB\` | \`${renderBar(entryKb, ENTRY_BUDGET_KB)}\` ${entryPct}% | ${isEntryOk ? '✅' : '❌'} |`,
    `| First Load | \`${firstLoadKb} KB\` | \`${FIRST_LOAD_BUDGET_KB} KB\` | \`${renderBar(firstLoadKb, FIRST_LOAD_BUDGET_KB)}\` ${firstLoadPct}% | ${isFirstLoadOk ? '✅' : '❌'} |`,
    '',
  ].join('\n');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`, 'utf8');
}

if (!isAllOk) {
  console.error('Bundle budget exceeded.');
  process.exit(1);
}
