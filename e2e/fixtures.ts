import { test as base, expect, type Page } from '@playwright/test';

const allowedErrors = new WeakMap<Page, RegExp[]>();

function trackConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  allowedErrors.set(page, []);
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

function assertNoUnexpectedErrors(page: Page, errors: string[]) {
  const allowed = allowedErrors.get(page) ?? [];
  const unexpected = errors.filter((e) => !allowed.some((p) => p.test(e)));
  expect(unexpected, 'browser console errors').toEqual([]);
}

/**
 * Every test starts from a fresh copy of the sample data, signed in via offline
 * test mode by default (and provides `signedOutPage` for auth tests). Fails if
 * the browser logs an error (R-Q-4).
 */
export const test = base.extend<{ signedOutPage: Page }>({
  page: async ({ context, page, request }, use) => {
    const reset = await request.post('/api/test/reset');
    expect(reset.ok(), 'resetting the test database').toBeTruthy();

    const login = await request.post('/api/test/login', {
      data: {
        email: 'alex@example.com',
        password: 'test-password',
        full_name: 'Alex Rivera',
      },
    });
    expect(login.ok(), 'signing in test user').toBeTruthy();
    const session = (await login.json()) as { access_token: string };

    await context.setExtraHTTPHeaders({
      Authorization: `Bearer ${session.access_token}`,
    });

    await page.addInitScript((saved) => {
      if (!window.sessionStorage.getItem('__accountable_seeded')) {
        window.localStorage.setItem('accountable-test-session', JSON.stringify(saved));
        window.sessionStorage.setItem('__accountable_seeded', '1');
      }
    }, session);

    const errors = trackConsoleErrors(page);
    await use(page);
    assertNoUnexpectedErrors(page, errors);
  },

  signedOutPage: async ({ browser, request }, use) => {
    const reset = await request.post('/api/test/reset');
    expect(reset.ok(), 'resetting the test database').toBeTruthy();
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = trackConsoleErrors(page);
    await use(page);
    assertNoUnexpectedErrors(page, errors);
    await context.close();
  },
});

/** For tests that cause errors on purpose, such as stopping the backend. */
export function allowConsoleErrors(page: Page, pattern: RegExp) {
  allowedErrors.get(page)?.push(pattern);
}

export { expect };
