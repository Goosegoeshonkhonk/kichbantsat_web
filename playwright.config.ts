import { config } from "dotenv";
import { defineConfig, devices } from "@playwright/test";

// The production build reads the dev database at build time (Cache Components prerender).
config({ path: ".env.local", quiet: true });

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const startCommand = process.env.CI ? "pnpm start" : "pnpm build && pnpm start";

// Use one worker so DB-backed auth tests don't race on the shared dev project.
export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL, locale: "vi-VN" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  workers: 1,
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: startCommand, url: baseURL, reuseExistingServer: true, timeout: 240_000 },
});
