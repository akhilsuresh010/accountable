import { defineConfig } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';

// The end-to-end tests run the app the same way `npm run dev` does, but on
// their own ports and their own database, so they never touch your data.
export const E2E_API_PORT = 8100;
export const E2E_WEB_PORT = 5180;
export const E2E_DB = path.join(os.tmpdir(), 'accountable-e2e', 'accountable-e2e.db');

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${E2E_WEB_PORT}`,
    channel: 'chrome',
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    url: `http://localhost:${E2E_WEB_PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    stdout: 'ignore',
    stderr: 'pipe',
    env: {
      UVICORN_PORT: String(E2E_API_PORT),
      ACCOUNTABLE_API_PORT: String(E2E_API_PORT),
      ACCOUNTABLE_WEB_PORT: String(E2E_WEB_PORT),
      ACCOUNTABLE_DB: E2E_DB,
      ACCOUNTABLE_TEST_MODE: '1',
    },
  },
});
