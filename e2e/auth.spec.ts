import { allowConsoleErrors, expect, test } from './fixtures';

test('signed-out visitors see Sign-in on every route and API calls return 401 (R-AUTH-2)', async ({
  signedOutPage,
}) => {
  for (const path of ['/', '/pipeline', '/deals', '/contacts', '/organizations']) {
    await signedOutPage.goto(path);
    await expect(signedOutPage.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await expect(signedOutPage.getByRole('link', { name: 'Dashboard' })).toHaveCount(0);
  }

  for (const apiPath of ['/api/organizations', '/api/contacts', '/api/deals', '/api/dashboard', '/api/meta']) {
    const resp = await signedOutPage.request.get(apiPath);
    expect(resp.status(), apiPath).toBe(401);
  }
});

test('invalid sign-in shows inline error, valid sign-in lands on Dashboard, and attribution shows on records', async ({
  signedOutPage,
}) => {
  allowConsoleErrors(signedOutPage, /401/);

  await signedOutPage.goto('/');
  await signedOutPage.getByLabel('Email').fill('alex@example.com');
  await signedOutPage.getByLabel('Password').fill('wrong-password');
  await signedOutPage.getByRole('button', { name: 'Sign in' }).click();
  await expect(signedOutPage.getByRole('alert')).toHaveText('Invalid email or password.');

  await signedOutPage.getByLabel('Password').fill('test-password');
  await signedOutPage.getByRole('button', { name: 'Sign in' }).click();
  await expect(signedOutPage.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

  // Create and edit an organization, verify attribution
  await signedOutPage.getByRole('link', { name: 'Organizations' }).click();
  await signedOutPage.getByRole('button', { name: 'Add organization' }).click();
  await signedOutPage.getByLabel('Name').fill('Harbor Logistics');
  await signedOutPage.getByRole('button', { name: 'Save organization' }).click();
  await signedOutPage.getByText('Harbor Logistics').click();

  await expect(signedOutPage.getByText('Added by')).toBeVisible();
  await expect(signedOutPage.getByText('Last changed by')).toBeVisible();
  await expect(signedOutPage.locator('.fact .v', { hasText: 'alex' })).toHaveCount(2);

  // Create a contact and log an activity, verify author on timeline
  await signedOutPage.getByRole('button', { name: 'Add contact' }).click();
  await signedOutPage.getByLabel('Name').fill('Jordan Blake');
  await signedOutPage.getByRole('button', { name: 'Save contact' }).click();
  await signedOutPage.getByRole('link', { name: 'Jordan Blake' }).click();
  await expect(signedOutPage.locator('.fact .v', { hasText: 'alex' })).toHaveCount(2);

  await signedOutPage.getByRole('button', { name: 'Log activity' }).first().click();
  await signedOutPage.getByLabel('Description').fill('Intro call with Jordan');
  await signedOutPage.getByRole('button', { name: 'Save activity' }).click();
  await expect(signedOutPage.locator('.tl-entry .meta', { hasText: 'alex' })).toBeVisible();

  // Create a deal and verify attribution
  await signedOutPage.getByRole('button', { name: 'Add deal' }).click();
  await signedOutPage.getByLabel('Name').fill('Harbor Pilot');
  await signedOutPage.getByLabel('Value').fill('15000');
  await signedOutPage.getByRole('button', { name: 'Save deal' }).click();
  await signedOutPage.getByRole('link', { name: 'Harbor Pilot' }).click();
  await expect(signedOutPage.locator('.fact .v', { hasText: 'alex' })).toHaveCount(2);

  // Sign out via user menu and verify return to Sign-in
  await signedOutPage.getByRole('button', { name: 'Account menu for alex' }).click();
  await signedOutPage.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(signedOutPage.getByRole('button', { name: 'Sign in' })).toBeVisible();
});
