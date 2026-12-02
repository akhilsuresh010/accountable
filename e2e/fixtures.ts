import { test as base, expect, type Page } from '@playwright/test';

const allowedErrors = new WeakMap<Page, RegExp[]>();

/**
 * Every test starts from a fresh copy of the sample data, and fails if the
 * browser logs an error (R-Q-4).
 */
export const test = base.extend({
  page: async ({ page, request }, use) => {
    const reset = await request.post('/api/test/reset');
    expect(reset.ok(), 'resetting the test database').toBeTruthy();
    const errors: string[] = [];
    allowedErrors.set(page, []);
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));
    await use(page);
    const allowed = allowedErrors.get(page) ?? [];
    const unexpected = errors.filter((e) => !allowed.some((p) => p.test(e)));
    expect(unexpected, 'browser console errors').toEqual([]);
  },
});

/** For tests that cause errors on purpose, such as stopping the backend. */
export function allowConsoleErrors(page: Page, pattern: RegExp) {
  allowedErrors.get(page)?.push(pattern);
}

export { expect };
