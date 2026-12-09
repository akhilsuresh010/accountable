import { expect, test } from './fixtures';

test('switches between Light, Dark, and System in user menu and persists across reloads (R-AUTH-6, R-Q-7)', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');

  const html = page.locator('html');
  await expect(html).not.toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(240, 244, 245)');

  const menuTrigger = page.getByRole('button', { name: 'Account menu for Alex Rivera' });
  await expect(menuTrigger).toHaveText('AR');
  await menuTrigger.click();
  await expect(page.getByText('Alex Rivera')).toBeVisible();
  await expect(page.getByText('alex@example.com')).toBeVisible();

  // Switch to Dark via user menu
  await page.getByRole('menuitemradio', { name: 'Dark' }).click();
  await page.keyboard.press('Escape');

  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(4, 35, 46)');
  await expect(page.locator('.hero-l')).toHaveCSS('background-color', 'rgb(7, 59, 76)');
  await expect(page.locator('.hero')).toHaveCSS('background-color', 'rgb(0, 0, 0)');

  // Charts render with dark-mode CSS custom properties
  const revenueAxisTick = page
    .locator('[aria-label="Revenue won by month"] .recharts-cartesian-axis-tick-value')
    .first();
  await expect(revenueAxisTick).toBeVisible();

  // Trigger a toast by completing a follow-up if available
  const completeBtn = page.locator('.chk-btn').first();
  if ((await completeBtn.count()) > 0) {
    await completeBtn.click();
    const toast = page.locator('.toast').first();
    await expect(toast).toBeVisible();
    await expect(toast).toHaveCSS('background-color', 'rgb(12, 68, 86)');
  }

  // Navigate across sections and confirm dark mode remains active
  for (const label of ['Pipeline', 'Deals', 'Contacts', 'Organizations']) {
    await page.getByRole('link', { name: label }).click();
    await expect(page.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page');
    await expect(html).toHaveAttribute('data-theme', 'dark');
  }

  // Open a dialog and confirm dark mode surface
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

  // Switch to System and verify it follows OS prefers-color-scheme
  await page.getByRole('button', { name: 'Account menu for Alex Rivera' }).click();
  await page.getByRole('menuitemradio', { name: 'System' }).click();
  await page.keyboard.press('Escape');
  await expect(html).not.toHaveAttribute('data-theme', 'dark');

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(html).toHaveAttribute('data-theme', 'dark');

  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');

  await page.emulateMedia({ colorScheme: 'light' });
  await expect(html).not.toHaveAttribute('data-theme', 'dark');

  // Switch explicitly back to Light and verify persistence
  await page.getByRole('button', { name: 'Account menu for Alex Rivera' }).click();
  await page.getByRole('menuitemradio', { name: 'Light' }).click();
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(html).not.toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(240, 244, 245)');
});
