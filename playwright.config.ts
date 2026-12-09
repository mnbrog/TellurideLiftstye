import { defineConfig, devices } from "@playwright/test";

/**
 * Runs against a production build (`pnpm e2e` builds first) served twice from
 * the same build:
 *  - shared mode on :3100, where the host picks the realtor
 *    (`<slug>.localhost`, plus 127.0.0.1 mapped to jw-group through TENANT_DOMAINS)
 *  - standalone mode on :3101, with TENANT_DEFAULT=ouray-demo
 *
 * Set PW_CHROMIUM_PATH to use a Chromium that's already installed.
 */
export const SHARED = "3100";
export const STANDALONE = "3101";

const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  // Reduced motion: screenshots catch the settled page, not an entrance animation.
  use: {
    trace: "off",
    launchOptions: { executablePath },
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: [
    {
      command: `pnpm --filter @realtor/web exec next start -p ${SHARED}`,
      url: `http://127.0.0.1:${SHARED}/api/health`,
      env: { TENANT_DOMAINS: "127.0.0.1=jw-group", LEADS_DIR: "test-results/leads" },
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `pnpm --filter @realtor/web exec next start -p ${STANDALONE}`,
      url: `http://127.0.0.1:${STANDALONE}/api/health`,
      env: { TENANT_DEFAULT: "ouray-demo" },
      reuseExistingServer: !process.env.CI,
    },
  ],
});
