import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Integration tests read DATABASE_URL and the Supabase keys from .env.local (never committed).
config({ path: ".env.local", quiet: true });

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      // Next.js supplies this guard in application builds; unit tests run in a plain Node environment.
      "server-only": fileURLToPath(new URL("./tests/mocks/server-only.ts", import.meta.url)),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.ts", "tests/unit/**/*.test.tsx"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          // Integration tests share one dev database; run files one at a time.
          fileParallelism: false,
        },
      },
    ],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
