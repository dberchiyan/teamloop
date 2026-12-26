import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { resetRateLimits } from '../../support/db.js';

test.describe.serial('Auth UI flow', () => {
  const tag = randomUUID().slice(0, 8);
  const email = `ui-auth-${tag}@teamloop.test`;
  const password = 'Password123!';

  test.beforeAll(async () => {
    await resetRateLimits();
  });

  test('registers workspace, toggles dark/light theme, signs out, and signs back in', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: 'Create workspace' })).toBeVisible();

    await page.getByLabel('Workspace name').fill(`Studio ${tag}`);
    await page.getByLabel('Your full name').fill('Marta Koval');
    await page.getByLabel('Work email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Create workspace' }).click();

    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();

    // Toggle theme via account menu and verify .dark class switches cleanly.
    const hadDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    await page.getByRole('button', { name: 'Open account menu' }).click();
    await page.getByRole('radio', { name: hadDark ? 'Light' : 'Dark' }).click();
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(!hadDark);

    // Sign out from the open account menu.
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

    // Sign back in and sign out cleanly at end (E2E-13).
    await page.getByLabel('Work email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();

    await page.getByRole('button', { name: 'Open account menu' }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });
});
