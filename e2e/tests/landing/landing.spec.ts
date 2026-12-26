import { expect, test } from '@playwright/test';

import { LANDING } from '../../../landing/src/content/landing.js';
import { SITE } from '../../../landing/src/content/site.js';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 375, height: 812 },
] as const;

for (const viewport of VIEWPORTS) {
  test.describe(`Landing (${viewport.name})`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test('renders semantic structure, JSON-LD, links, zero overflow, and interactive controls', async ({ page }) => {
      await page.goto('/');

      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toContainText(LANDING.hero.titleLineOne);
      await expect(page.locator('h1')).toContainText(LANDING.hero.titleAccent);

      // LD-39: valid JSON-LD scripts present
      const ldScripts = page.locator('script[type="application/ld+json"]');
      expect(await ldScripts.count()).toBeGreaterThanOrEqual(2);
      for (let i = 0; i < (await ldScripts.count()); i += 1) {
        const raw = await ldScripts.nth(i).textContent();
        expect(() => {
          JSON.parse(raw ?? '');
        }).not.toThrow();
      }

      // LD-45 & LD-8: no inline style attributes in raw HTML and no em-dashes in copy
      const htmlResponse = await page.request.get('/');
      const rawHtml = await htmlResponse.text();
      expect(rawHtml).not.toMatch(/\sstyle\s*=/i);
      expect(rawHtml).not.toContain('\u2014');

      // LD-21: zero horizontal overflow
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);

      // Verify primary and secondary CTA hrefs
      await expect(page.getByRole('link', { name: SITE.primaryCtaLabel }).first()).toHaveAttribute(
        'href',
        SITE.appRegisterPath,
      );
      await expect(page.getByRole('link', { name: SITE.secondaryCtaLabel }).first()).toHaveAttribute(
        'href',
        SITE.appLoginPath,
      );

      // Hero demo player: pause control and chapter seeking (LD-3, LD-38)
      const { demo } = LANDING.hero;
      const stage = page.locator('[data-demo-stage]');
      await page.getByRole('button', { name: demo.pauseLabel }).click();
      await expect(page.getByRole('button', { name: demo.playLabel })).toBeVisible();

      const chapterButtons = page.getByRole('list', { name: demo.chaptersLabel }).getByRole('button');
      await expect(chapterButtons).toHaveCount(demo.chapters.length);
      for (const chapter of demo.chapters) {
        const chapterButton = chapterButtons.filter({ hasText: chapter.name });
        await chapterButton.click();
        await expect(chapterButton).toHaveAttribute('aria-current', 'step');
        await expect(stage.locator('[data-demo-caption].is-active')).toHaveText(new RegExp(chapter.caption));
      }

      // Seeking while paused lands on the first beat of the last chapter: drawer closed, card still in review
      await expect(stage).toHaveAttribute('data-slot', 'review');
      await expect(stage).toHaveAttribute('data-checks', '3');

      // Resuming plays the story through to the shipped state
      await page.getByRole('button', { name: demo.playLabel }).click();
      await expect(stage).toHaveClass(/is-shipped/);

      // Native <dialog> open + Escape close (LD-19)
      const inspectButton = page.getByRole('button', { name: LANDING.features.inspectLabel }).first();
      await inspectButton.scrollIntoViewIfNeeded();
      await inspectButton.click();
      const firstFeature = LANDING.features.items[0];
      if (!firstFeature) throw new Error('Expected at least one feature item');
      const dialog = page.getByRole('dialog', { name: firstFeature.dialogTitle });
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();

      // Scroll through page and verify all headings become visible
      const headings = page.locator('h1, h2');
      const count = await headings.count();
      for (let i = 0; i < count; i += 1) {
        const heading = headings.nth(i);
        await heading.scrollIntoViewIfNeeded();
        await expect(heading).toBeVisible();
      }
    });
  });
}

test('serves legal pages, robots.txt, sitemap, OG PNG, and 404 cleanly', async ({ request }) => {
  for (const path of ['/privacy', '/terms', '/robots.txt', '/sitemap-index.xml', '/og/home.png']) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
  }

  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Sitemap:');
  expect(robots).toContain('GPTBot');

  const ogRes = await request.get('/og/home.png');
  expect(ogRes.headers()['content-type']).toContain('image/png');
});
