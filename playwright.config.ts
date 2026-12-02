import { defineConfig, devices } from "@playwright/test";

/**
 * E2E: the 10-step demo journey on desktop (1440×900) and mobile (iPhone 13, Chromium).
 * Runs against a production build. Traces and screenshots are off by default; the
 * screenshot spec writes its own evidence to docs/audit/screenshots/.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    // E2E_BASE_URL=https://<deployment> runs the same suite against a deployed URL (no local server).
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    // Protected Vercel deployments: pass the project's automation bypass secret via env (never committed).
    extraHTTPHeaders: process.env.VERCEL_AUTOMATION_BYPASS_SECRET
      ? { "x-vercel-protection-bypass": process.env.VERCEL_AUTOMATION_BYPASS_SECRET, "x-vercel-set-bypass-cookie": "true" }
      : undefined,
    trace: "off",
    screenshot: "off",
    video: "off",
    acceptDownloads: true,
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
    },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], browserName: "chromium", defaultBrowserType: "chromium" },
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run build && npm run start",
        url: "http://localhost:3000",
        reuseExistingServer: true,
        timeout: 240_000,
        // Local runs exercise the early-access form; public builds keep it closed by default.
        env: { NEXT_PUBLIC_LIVESPLIT_INTEREST_OPEN: "1", LIVESPLIT_INTEREST_OPEN: "1" },
      },
});
