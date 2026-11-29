import { config } from "dotenv";
import { defineConfig, devices } from "@playwright/test";

// The production build reads the dev database at build time (Cache Components prerender).
config({ path: ".env.local", quiet: true });

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

// Minimal for Task 6; Task 12 adds the mobile/desktop projects and CI settings.
export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL, locale: "vi-VN" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: "pnpm build && pnpm start", url: baseURL, reuseExistingServer: true, timeout: 240_000 },
});
