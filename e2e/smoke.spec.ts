import { test, expect } from './fixtures';

test('the app opens on the Dashboard (R-RUN-2)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
  await expect(page).toHaveTitle('Accountable');
});
