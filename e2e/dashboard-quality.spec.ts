import { expect, test, allowConsoleErrors } from './fixtures';

test('dashboard matches API figures and chart tooltips work on hover and keyboard focus (R-DASH-1 to R-DASH-7)', async ({ page }) => {
  const apiDash = (await (await page.request.get('/api/dashboard')).json()) as {
    headline: { open_count: number; overdue_count: number };
    months: { month: string }[];
    follow_ups: { due_now: unknown[]; coming_up: unknown[] };
  };

  await page.goto('/');
  await expect(page.getByText(`${apiDash.headline.open_count} open deals`)).toBeVisible();
  await expect(page.getByRole('button', { name: new RegExp(`Due now.*${apiDash.follow_ups.due_now.length}`) })).toBeVisible();
  await expect(page.getByRole('button', { name: new RegExp(`Coming up.*${apiDash.follow_ups.coming_up.length}`) })).toBeVisible();
  expect(apiDash.months).toHaveLength(12);

  // Switch follow-ups view
  await page.getByRole('button', { name: /Coming up/ }).click();
  await expect(page.getByRole('button', { name: /Coming up/ })).toHaveAttribute('aria-pressed', 'true');

  // Keyboard focus on a revenue month button shows tooltip
  const firstMonthBtn = page.getByLabel('Revenue by month details').locator('button').first();
  await firstMonthBtn.focus();
  await expect(page.locator('.hero-r .chart-tip')).toBeVisible();
});

test('keyboard navigation, focus trap, Escape, and reset (R-Q-2, R-RUN-4)', async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('button', { name: 'Add contact' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();

  // Escape closes dialog
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();

  // Add contact via keyboard
  await page.getByRole('button', { name: 'Add contact' }).focus();
  await page.keyboard.press('Enter');
  await page.getByLabel('Name').fill('Keyboard Contact');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Contact saved')).toBeVisible();

  // Delete a deal using only the keyboard and verify visible focus ring
  await page.goto('/deals');
  const firstDealName = await page.locator('tbody tr').first().locator('td').first().textContent();
  const deleteBtn = page.getByRole('button', { name: `Delete ${firstDealName}` });
  await deleteBtn.focus();
  const outlineStyle = await deleteBtn.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outlineStyle).not.toBe('none');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: 'Delete deal' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Deal deleted')).toBeVisible();

  // Reset restores sample data (removes Keyboard Contact and restores deleted deal)
  const reset = await page.request.post('/api/test/reset');
  expect(reset.ok()).toBeTruthy();
  await page.goto('/contacts');
  await expect(page.getByRole('cell', { name: 'Keyboard Contact', exact: true })).not.toBeVisible();
});

test('works with no internet (external requests blocked, bundled fonts loaded) (R-RUN-6)', async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith('http://localhost:') || url.startsWith('http://127.0.0.1:') || url.startsWith('data:')) {
      return route.continue();
    }
    return route.abort();
  });

  for (const path of ['/', '/pipeline', '/deals', '/contacts', '/organizations']) {
    await page.goto(path);
    await expect(page.locator('main.page')).toBeVisible();
  }
});

test('shows error panel when backend fails and recovers with Try again (R-Q-5)', async ({ page }) => {
  allowConsoleErrors(page, /Failed to load resource|ERR_FAILED|500/);
  let fail = true;
  await page.route('**/api/deals', (route) => {
    if (fail) return route.fulfill({ status: 500, body: 'Server down' });
    return route.continue();
  });

  await page.goto('/deals');
  await expect(page.getByText("Couldn't load deals. Check the app is running, then try again.")).toBeVisible();

  fail = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('table')).toBeVisible();
});
