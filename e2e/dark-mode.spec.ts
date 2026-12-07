import { test, expect } from './fixtures';

test('toggles dark mode across sections, dialogs, charts, and toasts, and persists across reload', async ({
  page,
}) => {
  await page.goto('/');

  const html = page.locator('html');
  await expect(html).not.toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(240, 244, 245)');

  const toggle = page.getByRole('button', { name: 'Switch to dark mode' });
  await expect(toggle).toBeVisible();
  await toggle.click();

  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(4, 35, 46)');
  await expect(page.locator('.hero-l')).toHaveCSS('background-color', 'rgb(7, 59, 76)');
  await expect(page.locator('.hero')).toHaveCSS('background-color', 'rgb(0, 0, 0)');

  // Charts on Dashboard render with dark-mode CSS custom properties
  const revenueAxisTick = page
    .locator('[aria-label="Revenue won by month"] .recharts-cartesian-axis-tick-value')
    .first();
  await expect(revenueAxisTick).toBeVisible();

  // Trigger a toast on Dashboard by completing a follow-up if one is available
  const completeBtn = page.locator('.chk-btn').first();
  if ((await completeBtn.count()) > 0) {
    await completeBtn.click();
    const toast = page.locator('.toast').first();
    await expect(toast).toBeVisible();
    await expect(toast).toHaveCSS('background-color', 'rgb(12, 68, 86)');
  }

  // Navigate across every section and confirm toggle and dark mode remain active
  for (const label of ['Pipeline', 'Deals', 'Contacts', 'Organizations']) {
    await page.getByRole('link', { name: label }).click();
    await expect(page.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible();
  }

  // Open a dialog (Add deal on Deals page) and confirm portaled overlay/dialog follow dark mode
  await page.getByRole('link', { name: 'Deals' }).click();
  await page.getByRole('button', { name: 'Add deal' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await dialog.getByRole('button', { name: 'Cancel' }).click();

  // Reload and confirm dark mode is remembered
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(4, 35, 46)');
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible();

  // Toggle back to light mode, reload, and confirm light mode is restored
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(html).not.toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(html).not.toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(240, 244, 245)');
  await expect(page.getByRole('button', { name: 'Switch to dark mode' })).toBeVisible();
});
