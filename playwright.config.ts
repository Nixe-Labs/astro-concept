import { defineConfig, devices } from "@playwright/test";

// e2e runs against the static export (npm run build, served on :3200), or against the dev server when
// E2E_BASE is set (scene work: E2E_BASE=http://localhost:3100 npx playwright test tests/e2e/hero.spec.ts).
const base = process.env.E2E_BASE ?? "http://127.0.0.1:3200";

export default defineConfig({
  testDir: "tests/e2e",
  // scene specs drive the dev-only lab routes (/lab/*), so they run under `next dev` (E2E_BASE); the static export
  // runs the whole-site specs
  testIgnore: process.env.E2E_BASE ? undefined : /(intro|hero|floor|overheard|print|occasions|reviews|reels|run|ticket)\.spec\.ts$/,
  timeout: 60_000,
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: base, trace: "retain-on-failure" },
  webServer: process.env.E2E_BASE
    ? undefined
    : { command: "npm run serve", url: base, reuseExistingServer: true, timeout: 30_000 },
  projects: [
    { name: "iphone-webkit", use: { ...devices["iPhone 15"] } },
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
});
