import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface UnitTestCase {
  readonly name: string;
  readonly isPassed: boolean;
  readonly durationMs: number;
}

const PROGRESS_BAR_WIDTH = 12;
const PERCENT_SCALE = 100;

const renderProgressBar = (ratio: number): string => {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = Math.round(clamped * PROGRESS_BAR_WIDTH);
  return `${'█'.repeat(filled)}${'░'.repeat(PROGRESS_BAR_WIDTH - filled)}`;
};

const escapeCell = (text: string): string => text.replace(/\|/g, '\\|').trim();

const parseTapCases = (tap: string): UnitTestCase[] => {
  const lines = tap.split(/\r?\n/);
  const cases: UnitTestCase[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    const match = /^ {4}(ok|not ok) \d+ - (.+)$/.exec(line);
    if (!match) {
      continue;
    }
    const isPassed = match[1] === 'ok';
    const name = match[2] ?? 'Unnamed test';
    let durationMs = 0;
    for (let j = i + 1; j < Math.min(lines.length, i + 8); j += 1) {
      const durMatch = /duration_ms:\s*([0-9.]+)/.exec(lines[j] ?? '');
      if (durMatch?.[1]) {
        durationMs = Number(durMatch[1]);
        break;
      }
      if (/^ {4}(ok|not ok) /.test(lines[j] ?? '')) {
        break;
      }
    }
    cases.push({ name, isPassed, durationMs });
  }
  return cases;
};

const tapPath = resolve(process.argv[2] ?? 'unit-results.tap');
if (!existsSync(tapPath)) {
  process.exit(0);
}

const tapText = readFileSync(tapPath, 'utf8');
const cases = parseTapCases(tapText);
const total = cases.length;
const passed = cases.filter((c) => c.isPassed).length;
const failed = total - passed;
const passRate = total > 0 ? passed / total : 1;
const totalMs = cases.reduce((sum, c) => sum + c.durationMs, 0);

const lines: string[] = [
  `## ${failed === 0 ? '🟢' : '🔴'} Backend Unit Tests`,
  '',
  `\`${renderProgressBar(passRate)}\` **${(passRate * PERCENT_SCALE).toFixed(0)}%** pass rate · **${passed}/${total}** passed · **${totalMs.toFixed(1)}ms**`,
  '',
  '| Status | Total | Passed | Failed | Duration |',
  '| :---: | :---: | :---: | :---: | :---: |',
  `| **${failed === 0 ? '🟢 PASSED' : '🔴 FAILED'}** | ${total} | ✅ ${passed} | ${failed > 0 ? `❌ ${failed}` : '0'} | \`${totalMs.toFixed(1)}ms\` |`,
  '',
  `<details${failed > 0 ? ' open' : ''}>`,
  `<summary>All unit test cases (${total})</summary>`,
  '',
  '| | Test | Duration |',
  '| :---: | :--- | :---: |',
  ...cases.map(
    (item) => `| ${item.isPassed ? '✅' : '❌'} | ${escapeCell(item.name)} | \`${item.durationMs.toFixed(2)}ms\` |`,
  ),
  '',
  '</details>',
  '',
];

const markdown = `${lines.join('\n')}\n`;
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown, 'utf8');
} else {
  process.stdout.write(markdown);
}
