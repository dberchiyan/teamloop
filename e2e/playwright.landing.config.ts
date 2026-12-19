import { defineConfig } from '@playwright/test';

const LANDING_PORT = 4322;
const LANDING_URL = `http://127.0.0.1:${LANDING_PORT}`;

export default defineConfig({
  testDir: './tests/landing',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [['list']],
  use: {
    baseURL: LANDING_URL,
    browserName: 'chromium',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm --prefix ../landing run preview',
    url: LANDING_URL,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
