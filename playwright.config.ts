import { defineConfig, devices } from '@playwright/test'

const PORT = 5173

/**
 * Browser tests.
 *
 * These start the real app -- browser, API and database -- and drive it the
 * way a person would. They are what "it works" means around here.
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Escape hatch for machines that already have a managed Chromium and
        // cannot download one (locked-down laptops, prepared CI images).
        // Set CHROMIUM_PATH to its executable.
        ...(process.env.CHROMIUM_PATH
          ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } }
          : {}),
      },
    },
  ],
  webServer: {
    command: 'npm run dev',
    // Wait for the API, not just the web server. Vite answers within
    // milliseconds; the API has a database to open and migrations to apply,
    // and starting tests in between produces a blank "Loading..." page.
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
})
