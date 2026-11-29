import { defineConfig, devices } from '@playwright/test';

const PORT = 5173;
const baseURL = `http://localhost:${PORT}`;

/** Full Chromium build (new headless mode): closest to real Chrome for media/audio. */
const channel = 'chromium';

/** Fake microphone: auto-accept the permission prompt and feed a synthetic audio stream. */
const fakeMedia = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'];

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Serial by default: Chromium's fake media device is heavily contended across parallel
  // browsers on Windows (getUserMedia ~0.3 s alone vs ~25 s with 3 browsers), which made
  // voice tests time out. Override with --workers=N for non-voice runs.
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    // MSW is a service worker; Playwright's page.route() cannot see requests it answers.
    // E2E specs block service workers and mock the API with page.route + the shared resolver.
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'en-US',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: [/mobile\.spec\.ts/, /msw-smoke\.spec\.ts/],
      use: {
        ...devices['Desktop Chrome'],
        channel,
        viewport: { width: 1440, height: 900 },
        permissions: ['microphone', 'clipboard-read', 'clipboard-write'],
        launchOptions: { args: fakeMedia },
      },
    },
    {
      name: 'mobile',
      testMatch: [/mobile\.spec\.ts/, /screenshots\.spec\.ts/],
      use: {
        ...devices['iPhone 13'],
        browserName: 'chromium',
        channel,
        permissions: ['microphone'],
        launchOptions: { args: fakeMedia },
      },
    },
    {
      name: 'msw-smoke',
      testMatch: /msw-smoke\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], channel, serviceWorkers: 'allow' },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { VITE_USE_MOCKS: 'true' },
  },
});
