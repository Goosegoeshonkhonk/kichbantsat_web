// Creates a Hyperdrive config from a Postgres URL kept in .env.local, so the database password never
// appears in the shell history or on screen (every output line is redacted).
//
//   node scripts/create-hyperdrive.mjs <config-name> <ENV_VARIABLE>
//   node scripts/create-hyperdrive.mjs kbs-prod PROD_MIGRATION_DATABASE_URL
//
// Use the Supabase session pooler URL (port 5432): Hyperdrive pools connections itself, and Supabase
// Free direct connections are IPv6 only. Query caching stays off so row-level security never serves
// one person's rows to another.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import dotenv from "dotenv";

const [name, variable] = process.argv.slice(2);
if (!name || !variable) {
  console.error("Usage: node scripts/create-hyperdrive.mjs <config-name> <ENV_VARIABLE>");
  process.exit(1);
}

const local = dotenv.parse(readFileSync(".env.local"));
const url = process.env[variable] ?? local[variable];
if (!url) throw new Error(`${variable} is missing in .env.local`);

const password = new URL(url).password;
const secrets = [url, password, decodeURIComponent(password)].filter(Boolean);
const redact = (text) => secrets.reduce((out, secret) => out.split(secret).join("***"), text);

const child = spawn(
  "pnpm",
  ["exec", "wrangler", "hyperdrive", "create", name, "--connection-string", url, "--caching-disabled", "--origin-connection-limit", "5"],
  { stdio: ["ignore", "pipe", "pipe"] },
);
child.stdout.on("data", (chunk) => process.stdout.write(redact(chunk.toString())));
child.stderr.on("data", (chunk) => process.stderr.write(redact(chunk.toString())));
child.on("close", (code) => process.exit(code ?? 1));
