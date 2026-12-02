import { expect, test } from './fixtures';

test('record pages link together and edit/delete works (R-REC-1 to R-REC-3, R-REC-6)', async ({ page }) => {
  const deals = (await (await page.request.get('/api/deals')).json()) as {
    id: number;
    name: string;
    organization_id: number | null;
    organization_name: string | null;
    main_contact_id: number | null;
    main_contact_name: string | null;
  }[];
  const deal = deals.find((d) => d.organization_id && d.main_contact_id)!;

  await page.goto(`/deals/${deal.id}`);
  await expect(page.getByRole('heading', { name: deal.name })).toBeVisible();
  await page.getByRole('link', { name: deal.main_contact_name! }).first().click();

  await expect(page).toHaveURL(new RegExp(`/contacts/${deal.main_contact_id}$`));
  await expect(page.getByRole('heading', { name: deal.main_contact_name! })).toBeVisible();
  await page.getByRole('link', { name: deal.organization_name! }).first().click();

  await expect(page).toHaveURL(new RegExp(`/organizations/${deal.organization_id}$`));
  await expect(page.getByRole('heading', { name: deal.organization_name! })).toBeVisible();
  await expect(page.getByRole('link', { name: deal.name })).toBeVisible();

  // Edit from record page
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Industry').fill('Edited Industry');
  await page.getByRole('button', { name: 'Save organization' }).click();
  await expect(page.getByText('Edited Industry')).toBeVisible();

  // Delete from record page returns to list
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete organization' }).click();
  await expect(page).toHaveURL(/\/organizations$/);
});

test('activities: log on contact and deal, edit, delete, mark done from timeline and dashboard (R-REC-4, R-REC-5, R-ACT-1 to R-ACT-3)', async ({ page }) => {
  const meta = (await (await page.request.get('/api/meta')).json()) as { today: string };
  const deals = (await (await page.request.get('/api/deals')).json()) as {
    id: number;
    name: string;
    main_contact_id: number | null;
    main_contact_name: string | null;
  }[];
  const deal = deals.find((d) => d.main_contact_id !== null)!;

  // Log a call with a follow-up due today on the contact
  await page.goto(`/contacts/${deal.main_contact_id}`);
  await page.getByRole('button', { name: 'Log activity' }).click();
  await page.getByLabel('Type').selectOption('call');
  await page.getByLabel('Description').fill('Follow up call with buyer');
  await page.getByLabel('Follow-up date').fill(meta.today);
  await page.getByRole('button', { name: 'Save activity' }).click();
  await expect(page.getByText('Follow up call with buyer')).toBeVisible();

  // Log an activity on the deal -> also appears on main contact's timeline
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole('button', { name: 'Log activity' }).click();
  await page.getByLabel('Description').fill('Sent revised proposal PDF');
  await page.getByLabel('Follow-up date').fill(meta.today);
  await page.getByRole('button', { name: 'Save activity' }).click();
  await expect(page.getByText('Sent revised proposal PDF')).toBeVisible();

  // Edit the deal activity
  await page.getByRole('button', { name: 'Actions for Sent revised proposal PDF' }).click();
  await page.getByRole('menuitem', { name: 'Edit' }).click();
  await page.getByLabel('Description').fill('Sent final proposal PDF');
  await page.getByRole('button', { name: 'Save activity' }).click();
  await expect(page.getByText('Sent final proposal PDF')).toBeVisible();

  // Check contact timeline shows the deal's activity with deal link
  await page.goto(`/contacts/${deal.main_contact_id}`);
  await expect(page.getByText('Sent final proposal PDF')).toBeVisible();

  // Mark the contact's own task done from the timeline
  const markDoneBtn = page
    .locator('.tl-entry', { hasText: 'Follow up call with buyer' })
    .getByRole('button', { name: 'Mark done' });
  await markDoneBtn.click();
  await expect(page.getByText('Task marked done')).toBeVisible();

  // Dashboard shows the deal task in Due now; marking done removes it
  await page.goto('/');
  const followUpsPanel = page.locator('.panel', { has: page.getByRole('heading', { name: 'Follow-ups' }) });
  await expect(followUpsPanel.getByText('Sent final proposal PDF')).toBeVisible();
  await followUpsPanel.getByRole('checkbox', { name: 'Mark Sent final proposal PDF done' }).click();
  await expect(followUpsPanel.getByText('Sent final proposal PDF')).not.toBeVisible();

  // Delete the activity from the deal timeline
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole('button', { name: 'Actions for Sent final proposal PDF' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete activity' }).click();
  await expect(page.getByText('Sent final proposal PDF')).not.toBeVisible();
});
