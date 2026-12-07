import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface PlaywrightResult {
  readonly status?: string;
  readonly duration?: number;
  readonly error?: { readonly message?: string };
}

interface PlaywrightTest {
  readonly status?: string;
  readonly results?: readonly PlaywrightResult[];
}

interface PlaywrightSpec {
  readonly title: string;
  readonly file?: string;
  readonly line?: number;
  readonly tests?: readonly PlaywrightTest[];
}

interface PlaywrightSuite {
  readonly title?: string;
  readonly file?: string;
  readonly specs?: readonly PlaywrightSpec[];
  readonly suites?: readonly PlaywrightSuite[];
}

interface PlaywrightReport {
  readonly suites?: readonly PlaywrightSuite[];
  readonly stats?: { readonly duration?: number };
}

interface FlattenedTest {
  readonly file: string;
  readonly suite: string;
  readonly title: string;
  readonly line: number;
  readonly status: 'passed' | 'failed' | 'flaky' | 'skipped';
  readonly durationMs: number;
  readonly errorMessage?: string;
}

const PROGRESS_BAR_WIDTH = 12;
const PERCENT_SCALE = 100;
const MS_PER_SECOND = 1000;

const parseArg = (prefix: string): string | undefined => {
  const arg = process.argv.find((a) => a.startsWith(prefix));
  return arg ? arg.slice(prefix.length) : undefined;
};

const renderProgressBar = (ratio: number): string => {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = Math.round(clamped * PROGRESS_BAR_WIDTH);
  return `${'█'.repeat(filled)}${'░'.repeat(PROGRESS_BAR_WIDTH - filled)}`;
};

const formatDuration = (ms: number): string =>
  ms >= MS_PER_SECOND ? `${(ms / MS_PER_SECOND).toFixed(2)}s` : `${Math.round(ms)}ms`;

const escapeCell = (text: string): string => text.replace(/\|/g, '\\|').trim();

const collectTests = (
  suites: readonly PlaywrightSuite[] | undefined,
  parentTitle: string,
  out: FlattenedTest[],
): void => {
  if (!suites) {
    return;
  }
  for (const suite of suites) {
    const nextSuite = suite.title ? (parentTitle ? `${parentTitle} › ${suite.title}` : suite.title) : parentTitle;
    if (suite.specs) {
      for (const spec of suite.specs) {
        const test = spec.tests?.[0];
        const lastResult = test?.results?.[test.results.length - 1];
        const rawStatus = test?.status ?? lastResult?.status ?? 'failed';
        let status: FlattenedTest['status'] = 'failed';
        if (rawStatus === 'expected' || rawStatus === 'passed') {
          status = 'passed';
        } else if (rawStatus === 'flaky') {
          status = 'flaky';
        } else if (rawStatus === 'skipped') {
          status = 'skipped';
        }
        const durationMs = test?.results?.reduce((sum, r) => sum + (r.duration ?? 0), 0) ?? 0;
        const errorMessage = lastResult?.error?.message;
        out.push({
          file: spec.file ?? suite.file ?? 'unknown',
          suite: nextSuite || 'E2E',
          title: spec.title,
          line: spec.line ?? 0,
          status,
          durationMs,
          ...(errorMessage !== undefined ? { errorMessage } : {}),
        });
      }
    }
    collectTests(suite.suites, nextSuite, out);
  }
};

const statusIcon = (status: FlattenedTest['status']): string => {
  if (status === 'passed') {
    return '✅';
  }
  if (status === 'flaky') {
    return '⚠️';
  }
  if (status === 'skipped') {
    return '⏭️';
  }
  return '❌';
};

const buildMarkdown = (title: string, report: PlaywrightReport): string => {
  const tests: FlattenedTest[] = [];
  collectTests(report.suites, '', tests);

  const total = tests.length;
  const passed = tests.filter((t) => t.status === 'passed').length;
  const flaky = tests.filter((t) => t.status === 'flaky').length;
  const failed = tests.filter((t) => t.status === 'failed').length;
  const skipped = tests.filter((t) => t.status === 'skipped').length;
  const executed = total - skipped;
  const passRate = executed > 0 ? (passed + flaky) / executed : 1;
  const passPercent = `${(passRate * PERCENT_SCALE).toFixed(0)}%`;
  const totalDurationMs = report.stats?.duration ?? tests.reduce((sum, t) => sum + t.durationMs, 0);
  const overallBadge = failed === 0 ? '🟢 PASSED' : '🔴 FAILED';

  const lines: string[] = [
    `## ${failed === 0 ? '🟢' : '🔴'} E2E Report — ${title}`,
    '',
    `\`${renderProgressBar(passRate)}\` **${passPercent}** pass rate · **${passed}/${total}** passed · **${formatDuration(totalDurationMs)}**`,
    '',
    '| Status | Total | Passed | Failed | Flaky | Skipped | Duration |',
    '| :---: | :---: | :---: | :---: | :---: | :---: | :---: |',
    `| **${overallBadge}** | ${total} | ✅ ${passed} | ${failed > 0 ? `❌ ${failed}` : '0'} | ${flaky > 0 ? `⚠️ ${flaky}` : '0'} | ${skipped} | \`${formatDuration(totalDurationMs)}\` |`,
    '',
    `<details${failed > 0 ? ' open' : ''}>`,
    `<summary>All test cases (${total})</summary>`,
    '',
    '| | Suite | Test | Duration |',
    '| :---: | :--- | :--- | :---: |',
    ...tests.map(
      (item) =>
        `| ${statusIcon(item.status)} | ${escapeCell(item.suite)} | ${escapeCell(item.title)} | \`${formatDuration(item.durationMs)}\` |`,
    ),
    '',
    '</details>',
    '',
  ];

  return `${lines.join('\n')}\n`;
};

const title = parseArg('--title=') ?? 'Playwright';
const reportPath = resolve(parseArg('--report=') ?? resolve(import.meta.dirname, '..', 'test-results', 'results.json'));

if (!existsSync(reportPath)) {
  const missing = `## ⚠️ E2E Report — ${title}\n\nNo Playwright JSON report found at \`${reportPath}\`.\n`;
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, missing, 'utf8');
  } else {
    process.stdout.write(missing);
  }
  process.exit(0);
}

const raw: unknown = JSON.parse(readFileSync(reportPath, 'utf8'));
const report = raw as PlaywrightReport;
const markdown = buildMarkdown(title, report);

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown, 'utf8');
} else {
  process.stdout.write(markdown);
}
