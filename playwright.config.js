import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:3100',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    colorScheme: 'light',
    locale: 'en-IE',
    timezoneId: 'Europe/Dublin',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'mobile',
      use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' },
    },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit-mobile', use: { ...devices['iPhone 13'] } },
  ],
  webServer: {
    command: 'node server.js',
    // Never inherit live provider credentials into the test server.
    env: {
      PORT: '3100',
      APP_PORT: '3100',
      NODE_ENV: 'test',
      VERCEL: '',
      VERCEL_ENV: '',
      RESEND_API_KEY: '',
      CONTACT_FROM_EMAIL: '',
      CONTACT_TO_EMAIL: '',
      UPSTASH_REDIS_REST_URL: '',
      UPSTASH_REDIS_REST_TOKEN: '',
    },
    url: 'http://127.0.0.1:3100',
    reuseExistingServer: false,
  },
});
