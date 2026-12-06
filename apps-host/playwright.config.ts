import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "test/e2e",
  timeout: 120_000,
  expect: { timeout: 20_000 },
  workers: 1,
  reporter: [["list"]],
  // PW_CHROMIUM: an already-installed Chromium instead of Playwright's download
  use: { browserName: "chromium", headless: true, launchOptions: { executablePath: process.env.PW_CHROMIUM || undefined } },
});
