import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.RIPPLE_E2E_PORT || 4173);
export const RELAY_PORT = Number(process.env.RIPPLE_RELAY_PORT || 7448);
export default defineConfig({
  testDir: "e2e",
  snapshotPathTemplate: "{testDir}/__snapshots__/{testFileName}/{arg}{ext}",
  globalSetup: "./e2e/global-setup.ts",
  testIgnore: ["**/perf.spec.ts"],
  timeout: 60_000,
  fullyParallel: true,
  workers: 4,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
    // PW_CHROMIUM: an already-installed Chromium instead of Playwright's download
    launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"], executablePath: process.env.PW_CHROMIUM || undefined },
  },
  webServer: [
    {
      command: `npx vite build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
      url: `http://127.0.0.1:${PORT}`,
      reuseExistingServer: !process.env.CI && !process.env.RIPPLE_E2E_PORT,
      timeout: 120_000,
    },
    {
      // sync's local Nostr relay (needs `npm ci` in ../sync): Trystero signalling for the P2P specs, nothing leaves the box
      command: `node ../sync/test/support/nostr-relay.mjs`,
      port: RELAY_PORT,
      env: { RELAY_PORT: String(RELAY_PORT) },
      reuseExistingServer: !process.env.CI && !process.env.RIPPLE_RELAY_PORT,
      timeout: 30_000,
    },
  ],
});
