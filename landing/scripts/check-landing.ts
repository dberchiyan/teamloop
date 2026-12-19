import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST_DIR = resolve(import.meta.dirname, '..', 'dist');
const MAX_FIRST_VIEW_GZIP_BYTES = 100 * 1024;
const MAX_JS_GZIP_BYTES = 10 * 1024;
const MAX_TITLE_CHARS = 60;
const MAX_DESCRIPTION_CHARS = 155;
const BYTES_PER_KB = 1024;

const REQUIRED_FILES = [
  'index.html',
  '404.html',
  'privacy.html',
  'terms.html',
  'robots.txt',
  'sitemap-index.xml',
  'og/home.png',
  'og/privacy.png',
  'og/terms.png',
] as const;

const walkFiles = (dir: string): string[] => {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else {
      results.push(fullPath);
    }
  }
  return results;
};

const gzipSize = (filePath: string): number => gzipSync(readFileSync(filePath)).byteLength;

const run = (): void => {
  const failures: string[] = [];

  for (const rel of REQUIRED_FILES) {
    if (!existsSync(join(DIST_DIR, rel))) {
      failures.push(`Missing required landing build file: ${rel}`);
    }
  }

  const allFiles = walkFiles(DIST_DIR);
  const htmlFiles = allFiles.filter((file) => file.endsWith('.html'));
  const cssFiles = allFiles.filter((file) => file.endsWith('.css'));
  const jsFiles = allFiles.filter((file) => file.endsWith('.js') || file.endsWith('.mjs'));

  const indexHtmlPath = join(DIST_DIR, 'index.html');
  const indexHtml = readFileSync(indexHtmlPath, 'utf8');
  const linkedCssPaths = [...indexHtml.matchAll(/href="(\/_landing\/[^"]+\.css)"/g)].map((match) =>
    join(DIST_DIR, (match[1] ?? '').replace(/^\//, '')),
  );

  const firstViewCssBytes = linkedCssPaths.reduce((sum, cssPath) => sum + gzipSize(cssPath), 0);
  const firstViewBytes = gzipSize(indexHtmlPath) + firstViewCssBytes;
  const totalJsBytes = jsFiles.reduce((sum, jsPath) => sum + gzipSize(jsPath), 0);

  if (firstViewBytes > MAX_FIRST_VIEW_GZIP_BYTES) {
    failures.push(
      `LD-33 budget exceeded: first-view HTML+CSS ${(firstViewBytes / BYTES_PER_KB).toFixed(1)} KB > 100 KB gzip`,
    );
  }

  if (totalJsBytes > MAX_JS_GZIP_BYTES) {
    failures.push(`LD-33 budget exceeded: total JS ${(totalJsBytes / BYTES_PER_KB).toFixed(1)} KB > 10 KB gzip`);
  }

  for (const htmlFile of htmlFiles) {
    const html = readFileSync(htmlFile, 'utf8');
    const rel = htmlFile.slice(DIST_DIR.length + 1);

    if (/\sstyle\s*=/i.test(html)) {
      failures.push(`LD-45 violation: inline style attribute found in ${rel}`);
    }
    if (/<style[\s>]/i.test(html)) {
      failures.push(`LD-45 violation: inline <style> block found in ${rel}`);
    }
    if (html.includes('\u2014')) {
      failures.push(`LD-8 violation: em-dash found in ${rel}`);
    }

    const titleMatch = /<title>([^<]+)<\/title>/i.exec(html);
    const titleText = titleMatch?.[1]?.trim() ?? '';
    if (titleText.length === 0 || titleText.length > MAX_TITLE_CHARS) {
      failures.push(`LD-39 violation in ${rel}: title length ${titleText.length} (expected 1..${MAX_TITLE_CHARS})`);
    }

    const descMatch = /<meta\s+name="description"\s+content="([^"]+)"/i.exec(html);
    const descText = descMatch?.[1]?.trim() ?? '';
    if (descText.length === 0 || descText.length > MAX_DESCRIPTION_CHARS) {
      failures.push(
        `LD-39 violation in ${rel}: description length ${descText.length} (expected 1..${MAX_DESCRIPTION_CHARS})`,
      );
    }

    const h1Count = [...html.matchAll(/<h1[\s>]/gi)].length;
    if (h1Count !== 1) {
      failures.push(`LD-36 violation in ${rel}: expected exactly 1 <h1>, found ${h1Count}`);
    }
  }

  if (failures.length > 0) {
    console.error(failures.join('\n'));
    process.exit(1);
  }

  console.log(
    `Landing check passed: ${htmlFiles.length} HTML, ${cssFiles.length} CSS, ${jsFiles.length} JS | first-view=${(firstViewBytes / BYTES_PER_KB).toFixed(1)} KB gzip (limit 100 KB), total JS=${(totalJsBytes / BYTES_PER_KB).toFixed(1)} KB gzip (limit 10 KB).`,
  );
};

run();
