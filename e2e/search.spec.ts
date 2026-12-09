import { expect, test } from './fixtures';

test('global search finds organizations, contacts, and deals regardless of case and opens record pages (R-SEARCH-1 to R-SEARCH-3)', async ({
  page,
}) => {
  await page.goto('/');

  const searchBox = page.getByRole('combobox', { name: 'Global search' });
  await searchBox.fill('bRiGhT');

  const listbox = page.getByRole('listbox', { name: 'Search results' });
  await expect(listbox).toBeVisible();
  await expect(listbox.getByRole('group', { name: 'Organizations' })).toBeVisible();
  await expect(
    listbox.getByRole('option', { name: 'Brightline Logistics' }),
  ).toBeVisible();

  // Click an organization result
  await listbox.getByRole('option', { name: 'Brightline Logistics' }).click();
  await expect(page).toHaveURL(/\/organizations\/\d+$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Brightline Logistics' })).toBeVisible();

  // Search for a contact and open via keyboard ArrowDown + Enter
  await searchBox.fill('pRiYa');
  await expect(listbox.getByRole('option', { name: 'Priya Shah' })).toBeVisible();
  await searchBox.press('ArrowDown');
  await searchBox.press('Enter');
  await expect(page).toHaveURL(/\/contacts\/\d+$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Priya Shah' })).toBeVisible();

  // Search for a deal and open on click
  await searchBox.fill('wArEhOuSe');
  await expect(listbox.getByRole('option', { name: 'Warehouse sensors pilot' })).toBeVisible();
  await listbox.getByRole('option', { name: 'Warehouse sensors pilot' }).click();
  await expect(page).toHaveURL(/\/deals\/\d+$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Warehouse sensors pilot' })).toBeVisible();

  // Search with no matches and close with Escape
  await searchBox.fill('zzzz-not-found');
  await expect(listbox.getByText('No matches')).toBeVisible();
  await searchBox.press('Escape');
  await expect(listbox).toBeHidden();
});
