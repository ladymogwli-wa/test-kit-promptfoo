import { defineConfig, devices } from '@playwright/test';

const PORT = process.env.QA_TARGET_PORT ?? '8080';
const BASE_URL = process.env.QA_TARGET_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './tests',
  // The .template.ts extension keeps the unfilled template out of every
  // run until you copy it to a real *.spec.ts file — see tests/capability-api.spec.template.ts.
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['list'], ['junit', { outputFile: 'results/playwright-junit.xml' }], ['json', { outputFile: 'results/playwright.json' }]]
    : [['list']],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
    // Optional override for environments with a pre-installed browser at a
    // fixed path (e.g. sandboxed CI runners) instead of Playwright's own
    // managed download. Leave unset to use Playwright's normal browser.
    launchOptions: process.env.PW_EXECUTABLE_PATH
      ? { executablePath: process.env.PW_EXECUTABLE_PATH }
      : {},
  },
});
