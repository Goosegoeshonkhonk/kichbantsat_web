import { config } from "dotenv";
import { withService } from "../client";
import { assertSeedAllowed, seedCounts, seedDev } from "./seed";

config({ path: ".env.local", quiet: true });

// pnpm db:seed — inserts missing prototype rows into the dev database. Never updates existing rows.
async function main() {
  assertSeedAllowed(process.env, process.argv.slice(2));
  const counts = await withService(async (tx) => {
    await seedDev(tx);
    return seedCounts(tx);
  });
  console.log("seeded:", counts);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
