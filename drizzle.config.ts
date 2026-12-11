import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local", quiet: true });

const migrationUrl = process.env.MIGRATION_DATABASE_URL;
if (!migrationUrl) {
  throw new Error("MIGRATION_DATABASE_URL is required for Drizzle migrations (use the Supabase session pooler on port 5432).");
}

// Migrations go through the session pooler (port 5432): the transaction pooler (6543) used by
// the app at runtime does not keep session state between statements.
export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema/index.ts",
  out: "./db/migrations",
  dbCredentials: {
    url: migrationUrl,
  },
});
