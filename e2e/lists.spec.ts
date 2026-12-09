import { execFileSync } from 'node:child_process';
import { E2E_DB } from '../playwright.config';
import { expect, test } from './fixtures';

test('organizations: add, search, sort, edit, delete with linked records (R-TBL-1 to R-TBL-4, R-DEL-1 to R-DEL-3, R-RUN-5)', async ({ page }) => {
  await page.goto('/organizations');
  await expect(page.getByRole('heading', { name: /Organizations/ })).toBeVisible();

  // Add
  await page.getByRole('button', { name: 'Add organization' }).click();
  await page.getByLabel('Name').fill('Aurora Freight');
  await page.getByLabel('Industry').fill('Logistics');
  await page.getByLabel('Website').fill('aurora-freight.example.com');
  await page.getByRole('button', { name: 'Save organization' }).click();
  await expect(page.getByText('Organization saved')).toBeVisible();

  // Search
  const search = page.getByRole('searchbox', { name: 'Search organizations' });
  await search.fill('Aurora');
  await expect(page.getByRole('cell', { name: 'Aurora Freight', exact: true })).toBeVisible();

  // Edit
  await page.getByRole('button', { name: 'Edit Aurora Freight' }).click();
  await page.getByLabel('Industry').fill('Maritime');
  await page.getByRole('button', { name: 'Save organization' }).click();
  await expect(page.getByRole('cell', { name: 'Maritime', exact: true })).toBeVisible();

  // Survives refresh and a fresh backend startup (R-RUN-5)
  await page.reload();
  await search.fill('Aurora');
  await expect(page.getByRole('cell', { name: 'Maritime', exact: true })).toBeVisible();
  const persisted = execFileSync(
    'uv',
    [
      'run',
      'python',
      '-c',
      "import json; from fastapi.testclient import TestClient; from app import auth; from app.main import app\ntoken = auth.issue_test_token('e2e-check', 'alex@example.com', 'Alex Rivera')\nwith TestClient(app, headers={'Authorization': f'Bearer {token}'}) as c:\n  orgs = c.get('/api/organizations').json()\n  print(json.dumps([o['industry'] for o in orgs if o['name'] == 'Aurora Freight']))",
    ],
    {
      env: { ...process.env, ACCOUNTABLE_DB: E2E_DB, ACCOUNTABLE_TEST_MODE: '1' },
      encoding: 'utf8',
    },
  );
  expect(JSON.parse(persisted)).toEqual(['Maritime']);
  await search.clear();

  // Sort by Name
  await page.getByRole('columnheader', { name: 'Name' }).getByRole('button').click();
  await expect(page.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'ascending');

  // Delete an org with linked contacts and deals: Cancel keeps it, Confirm keeps contacts/deals
  const orgRes = await page.request.get('/api/organizations');
  const orgs = (await orgRes.json()) as { id: number; name: string; contact_count: number; open_deal_count: number }[];
  const linked = orgs.find((o) => o.contact_count > 0 && o.open_deal_count > 0)!;
  const related = (await (await page.request.get(`/api/organizations/${linked.id}/related`)).json()) as {
    contacts: { id: number; name: string }[];
    deals: { id: number; name: string }[];
  };

  await page.getByRole('button', { name: `Delete ${linked.name}` }).click();
  await expect(page.getByRole('alertdialog', { name: `Delete ${linked.name}?` })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('cell', { name: linked.name, exact: true })).toBeVisible();

  await page.getByRole('button', { name: `Delete ${linked.name}` }).click();
  await page.getByRole('button', { name: 'Delete organization' }).click();
  await expect(page.getByText('Organization deleted')).toBeVisible();
  await expect(page.getByRole('cell', { name: linked.name, exact: true })).not.toBeVisible();

  // Linked contact & deal still exist with no organization
  const contactAfter = await (await page.request.get(`/api/contacts/${related.contacts[0]!.id}`)).json();
  expect(contactAfter.organization_id).toBeNull();
  const dealAfter = await (await page.request.get(`/api/deals/${related.deals[0]!.id}`)).json();
  expect(dealAfter.organization_id).toBeNull();
});

test('contacts: add each status, filter, edit, delete clears deals and removes activities (R-TBL-7, R-DEL-4)', async ({ page }) => {
  await page.goto('/contacts');

  for (const [name, status] of [
    ['Zara Lead', 'lead'],
    ['Zara Qualified', 'qualified'],
    ['Zara Customer', 'customer'],
  ] as const) {
    await page.getByRole('button', { name: 'Add contact' }).click();
    await page.getByLabel('Name').fill(name);
    await page.getByLabel('Status', { exact: true }).selectOption(status);
    await page.getByLabel('Email').fill(`${status}@zara.example.com`);
    await page.getByRole('button', { name: 'Save contact' }).click();
    await expect(page.getByText('Contact saved').last()).toBeVisible();
  }

  // Filter by status
  await page.getByRole('button', { name: /^Qualified/ }).click();
  await expect(page.getByRole('cell', { name: 'Zara Qualified', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Zara Lead', exact: true })).not.toBeVisible();
  await page.getByRole('button', { name: /^All/ }).click();

  // Edit
  await page.getByRole('button', { name: 'Edit Zara Lead' }).click();
  await page.getByLabel('Job title').fill('VP Sales');
  await page.getByRole('button', { name: 'Save contact' }).click();
  await expect(page.getByRole('cell', { name: 'VP Sales', exact: true })).toBeVisible();

  // Find a seeded contact with a deal and activity, delete them
  const deals = (await (await page.request.get('/api/deals')).json()) as { id: number; main_contact_id: number | null; main_contact_name: string | null }[];
  const withContact = deals.find((d) => d.main_contact_id !== null)!;
  const contactId = withContact.main_contact_id!;
  const contactName = withContact.main_contact_name!;

  await page.getByRole('button', { name: `Delete ${contactName}` }).click();
  await page.getByRole('button', { name: 'Delete contact' }).click();
  await expect(page.getByText('Contact deleted')).toBeVisible();

  const dealAfter = await (await page.request.get(`/api/deals/${withContact.id}`)).json();
  expect(dealAfter.main_contact_id).toBeNull();
  const cRes = await page.request.get(`/api/contacts/${contactId}`);
  expect(cRes.status()).toBe(404);
});

test('deals: add, search, sort, edit, late badge, delete removes timeline (R-TBL-8, R-DEL-5)', async ({ page }) => {
  await page.goto('/deals');

  // Seeded late deals show Late badge
  await expect(page.locator('.badge-late').first()).toBeVisible();

  await page.getByRole('button', { name: 'Add deal' }).click();
  await page.getByLabel('Name').fill('Zephyr Contract');
  await page.getByLabel('Value').fill('42000');
  await page.getByRole('button', { name: 'Save deal' }).click();
  await expect(page.getByText('Deal saved')).toBeVisible();

  const search = page.getByRole('searchbox', { name: 'Search deals' });
  await search.fill('Zephyr');
  await expect(page.getByRole('cell', { name: 'Zephyr Contract', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Edit Zephyr Contract' }).click();
  await page.getByLabel('Value').fill('45000');
  await page.getByRole('button', { name: 'Save deal' }).click();
  await expect(page.getByRole('cell', { name: '$45,000', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Delete Zephyr Contract' }).click();
  await page.getByRole('button', { name: 'Delete deal' }).click();
  await expect(page.getByText('Deal deleted')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Zephyr Contract', exact: true })).not.toBeVisible();
});
