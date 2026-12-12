import { spawn } from "node:child_process";
import { config } from "dotenv";

config({ path: ".env.local" });

const command = process.argv[2] ?? "preview";
const args = process.argv.slice(3);
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("DATABASE_URL is required for local Cloudflare preview. Set it in .env.local.");
  process.exit(1);
}

process.env.CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE ??= databaseUrl;

const child = spawn(
  "pnpm",
  ["exec", "opennextjs-cloudflare", command, ...args],
  { stdio: "inherit", env: process.env },
);

child.on("error", (error) => {
  console.error("Could not start the OpenNext Cloudflare CLI:", error.message);
  process.exitCode = 1;
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exitCode = code ?? 1;
  }
});
