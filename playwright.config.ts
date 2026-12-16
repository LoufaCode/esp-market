import { defineConfig, devices } from "@playwright/test";

/** Parcours de bout en bout : application construite (`npm run build`) + pile Supabase locale. */
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  timeout: 60_000,
  use: { baseURL: "http://localhost:3000", trace: "off", locale: "fr-FR", timezoneId: "Africa/Dakar" },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testMatch: /(a11y|visitor)\.spec\.ts/ },
  ],
  webServer: { command: "npm run start", url: "http://localhost:3000", reuseExistingServer: true, timeout: 60_000 },
});
