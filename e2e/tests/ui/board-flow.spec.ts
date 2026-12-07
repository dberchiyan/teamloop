import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { resetRateLimits } from '../../support/db.js';

test.describe.serial('Team, Product, and Kanban Board UI flow', () => {
  const tag = randomUUID().slice(0, 8);
  const email = `ui-board-${tag}@teamloop.test`;
  const password = 'Password123!';

  test.beforeAll(async () => {
    await resetRateLimits();
  });

  test('creates team, product, and manages tasks across board stages and command palette', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Workspace name').fill(`Northstar ${tag}`);
    await page.getByLabel('Your full name').fill('Marta Koval');
    await page.getByLabel('Work email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Create workspace' }).click();
    await expect(page.getByRole('heading', { name: 'Studio' })).toBeVisible();

    // 1. Add a developer member and create a team.
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: /Team/ }).click();
    await expect(page.getByRole('heading', { name: 'Team', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Add member' }).click();
    await page.getByLabel('Full name').fill('Taras Melnyk');
    await page.getByLabel('Work email').fill(`taras-${tag}@teamloop.test`);
    await page.getByLabel('Temporary password').fill(password);
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();

    await expect(page.getByRole('button', { name: 'New team' }).first()).toBeVisible();
    await page.getByRole('button', { name: 'New team' }).first().click();
    await page.getByLabel('Team name').fill(`Platform ${tag}`);
    await page.getByLabel('Focus').fill('Core web product');
    await page.getByRole('button', { name: /Taras Melnyk/ }).click();
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('heading', { name: `Platform ${tag}` })).toBeVisible();

    // 2. Create a product linked to the team and open its Kanban board.
    await page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: /Products/ })
      .click();
    await expect(page.getByRole('heading', { name: 'Products', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'New product' }).first().click();
    await page.getByLabel('Code').fill('WEB');
    await page.getByLabel('Product name').fill(`Studio Web ${tag}`);
    await page.getByLabel('Brief').fill('Customer web application');
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('heading', { name: `Studio Web ${tag}` })).toBeVisible();

    await page.getByRole('link', { name: 'Open board' }).first().click();
    await expect(page.getByRole('heading', { name: `Studio Web ${tag}` })).toBeVisible();

    // Verify all 5 workflow columns are rendered.
    for (const column of ['Backlog', 'To Do', 'In Progress', 'In Review', 'Done']) {
      await expect(page.getByRole('region', { name: column })).toBeVisible();
    }

    // 3. Create a task via the Backlog quick-add button and detached right drawer.
    await page.getByRole('button', { name: 'Add task to Backlog' }).click();
    await page.getByLabel('Task title').fill('Ship Kanban board animations');
    await page.getByRole('button', { name: 'High', exact: true }).click();
    await page.getByRole('button', { name: 'Taras Melnyk' }).click();
    await page.getByLabel('Description').fill('Smooth spring reflow and drawer transitions.');
    await page.getByRole('button', { name: 'Create' }).click();

    await expect(
      page.getByRole('region', { name: 'Backlog' }).getByRole('button', { name: /Ship Kanban board animations/ }),
    ).toBeVisible();

    // 4. Open task drawer, move stage to In Progress, then verify in List view.
    await page.getByRole('button', { name: /Ship Kanban board animations/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'In Progress', exact: true }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(
      page.getByRole('region', { name: 'In Progress' }).getByRole('button', { name: /Ship Kanban board animations/ }),
    ).toBeVisible();

    await page.getByRole('radio', { name: 'List' }).click();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ship Kanban board animations' })).toBeVisible();
    await page.getByRole('radio', { name: 'Board' }).click();

    // 5. Delete task via drawer confirmation dialog.
    await page.getByRole('button', { name: /Ship Kanban board animations/ }).click();
    await page.getByRole('button', { name: 'Delete task' }).click();
    await page.getByRole('button', { name: 'Delete task' }).last().click();
    await expect(page.getByRole('button', { name: /Ship Kanban board animations/ })).toHaveCount(0);

    // 6. Open Command Palette via Search button and jump back to Overview.
    await page.getByRole('button', { name: 'Search...' }).click();
    await page.getByRole('textbox', { name: /Jump to a product/ }).fill('Overview');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Studio' })).toBeVisible();

    // Sign out cleanly at end (E2E-13).
    await page.getByRole('button', { name: 'Open account menu' }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });
});
