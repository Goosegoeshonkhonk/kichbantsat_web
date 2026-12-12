import { readFile } from "node:fs/promises";
import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env.local", quiet: true });

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to check whether the database schema is current.");
  }

  const journal = JSON.parse(await readFile("db/migrations/meta/_journal.json", "utf8")) as {
    entries: Array<{ tag: string; when: number }>;
  };
  const client = postgres(databaseUrl, { prepare: false, max: 1, connect_timeout: 8 });

  try {
    const appliedRows = await client<{ created_at: string | number }[]>`
      select created_at from drizzle.__drizzle_migrations
    `;
    const applied = new Set(appliedRows.map(({ created_at }) => Number(created_at)));
    const missing = journal.entries.filter(({ when }) => !applied.has(when));

    if (missing.length) {
      throw new Error(`Database schema is behind; apply reviewed migrations before integration tests: ${missing.map(({ tag }) => tag).join(", ")}`);
    }
    console.info(`Database schema is current (${journal.entries.length} migrations).`);
  } finally {
    await client.end({ timeout: 3 });
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Could not verify the database migration registry.");
  process.exitCode = 1;
});
