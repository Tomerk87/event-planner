import { defineConfig, devices } from '@playwright/test'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { parseEnv } from 'node:util'

// Ports of their own, so a development server already running (with the
// development database behind it) is never reused by the tests.
const port = 5174
const apiPort = 3102
const baseURL = `http://localhost:${port}`
// A second pair with email on, sending to Mailpit (backend
// docker-compose.dev.yml), for the email flows only (D88).
const emailPort = 5175
const emailApiPort = 3103
const emailBaseURL = `http://localhost:${emailPort}`
// The demo with the venues of V2.2 switched on (VITE_VENUES_ENABLED), for the
// venue tests only; every other test runs with venues off.
const venuesPort = 5176
const venuesBaseURL = `http://localhost:${venuesPort}`

/** The backend's test database; the real-account tests write to it. */
function testDatabaseUrl(): string {
  const envFile = path.resolve(import.meta.dirname, '../backend/.env')
  const values = existsSync(envFile)
    ? parseEnv(readFileSync(envFile, 'utf8'))
    : {}
  const url = process.env['TEST_DATABASE_URL'] ?? values['TEST_DATABASE_URL']
  if (!url || !new URL(url).pathname.endsWith('_test')) {
    throw new Error(
      'backend/.env must set TEST_DATABASE_URL (a *_test database)',
    )
  }
  return url
}

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env.CI,
  use: { baseURL },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: /(email|performance|venues)\.spec\.ts/,
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'] },
      testIgnore: /(email|performance|venues)\.spec\.ts/,
    },
    {
      name: 'venues-desktop',
      use: { ...devices['Desktop Chrome'], baseURL: venuesBaseURL },
      testMatch: /venues\.spec\.ts/,
    },
    {
      name: 'venues-mobile',
      use: { ...devices['Pixel 7'], baseURL: venuesBaseURL },
      testMatch: /venues\.spec\.ts/,
    },
    {
      // Run on request: npm run test:performance.
      name: 'performance',
      use: { ...devices['Desktop Chrome'] },
      testMatch: /performance\.spec\.ts/,
    },
    {
      name: 'email',
      use: { ...devices['Desktop Chrome'], baseURL: emailBaseURL },
      testMatch: /email\.spec\.ts/,
    },
  ],
  webServer: [
    {
      // The real API on the test database, for sign-up, sign-in and the
      // pages of a real account. The demo never calls it.
      command:
        'npm --prefix ../backend run build && node ../backend/dist/main.js',
      url: `http://localhost:${apiPort}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        DATABASE_URL: testDatabaseUrl(),
        PORT: String(apiPort),
        CORS_ORIGIN: baseURL,
        NODE_ENV: 'test',
        UPLOAD_DIR: mkdtempSync(path.join(tmpdir(), 'event-planner-e2e-')),
        // Every test signs up from the same address.
        AUTH_ATTEMPTS_PER_MINUTE: '100000',
        RSVP_LIMIT_PER_IP: '100000',
        RSVP_LIMIT_PER_PHONE: '100000',
        // Venues on the server (V2.2): only the venues-* projects' frontend
        // (VITE_VENUES_ENABLED) uses them; the others prove nothing changes.
        VENUES_ENABLED: 'true',
      },
    },
    {
      command: `npm run dev -- --port ${port} --strictPort`,
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      env: { API_URL: `http://localhost:${apiPort}` },
    },
    {
      // Started once the first server, which builds the backend, answers.
      command: `sh -c 'until curl -sf http://localhost:${apiPort}/api/health >/dev/null; do sleep 1; done; node ../backend/dist/main.js'`,
      url: `http://localhost:${emailApiPort}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        DATABASE_URL: testDatabaseUrl(),
        PORT: String(emailApiPort),
        CORS_ORIGIN: emailBaseURL,
        NODE_ENV: 'test',
        UPLOAD_DIR: mkdtempSync(path.join(tmpdir(), 'event-planner-e2e-')),
        AUTH_ATTEMPTS_PER_MINUTE: '100000',
        RSVP_LIMIT_PER_IP: '100000',
        RSVP_LIMIT_PER_PHONE: '100000',
        EMAIL_MODE: 'smtp',
        SMTP_HOST: 'localhost',
        SMTP_PORT: '1025',
        EMAIL_FROM: 'Event Planner <noreply@localhost>',
        EMAIL_LIMIT_PER_HOUR: '100',
      },
    },
    {
      command: `npm run dev -- --port ${emailPort} --strictPort`,
      url: emailBaseURL,
      reuseExistingServer: !process.env.CI,
      env: { API_URL: `http://localhost:${emailApiPort}` },
    },
    {
      command: `npm run dev -- --port ${venuesPort} --strictPort`,
      url: venuesBaseURL,
      reuseExistingServer: !process.env.CI,
      env: {
        API_URL: `http://localhost:${apiPort}`,
        VITE_VENUES_ENABLED: 'true',
      },
    },
  ],
})
