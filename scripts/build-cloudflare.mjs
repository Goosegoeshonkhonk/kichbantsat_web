import { spawn } from "node:child_process";
import { access, readdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import dotenv from "dotenv";
import { dropCachedReads } from "./drop-cached-reads.mjs";

// Keep private values available to Next during prerendering, but do not ship them
// inside OpenNext's generated Worker environment module.
dotenv.config({ path: ".env.local", quiet: true });

const outputPath = path.resolve(".open-next/cloudflare/next-env.mjs");
const temporaryPath = `${outputPath}.${process.pid}.tmp`;
const child = spawn("pnpm", ["exec", "opennextjs-cloudflare", "build"], {
  stdio: "inherit",
  env: process.env,
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

async function sanitizeGeneratedEnvironment() {
  try {
    await access(outputPath);
  } catch (error) {
    if (error.code === "ENOENT") {
      console.warn("No generated Cloudflare environment artifact was present to sanitize.");
      return;
    }
    throw error;
  }

  const generated = await import(`${pathToFileURL(outputPath).href}?sanitized=${Date.now()}`);
  const modes = ["production", "development", "test"];
  const safeExports = modes.map((mode) => {
    const publicVars = Object.fromEntries(
      Object.entries(generated[mode] ?? {}).filter(([name]) => name.startsWith("NEXT_PUBLIC_")),
    );
    return `export const ${mode} = ${JSON.stringify(publicVars)};\n`;
  });
  await writeFile(temporaryPath, safeExports.join(""), { mode: 0o600 });
  await rename(temporaryPath, outputPath);
  console.info("Removed non-public environment values from the Cloudflare build artifact.");
}

async function assertNoPrivateValuesInArtifacts() {
  const privateValues = new Map(
    Object.entries(process.env).filter(([name, value]) =>
      value && value.length >= 8 &&
      !name.startsWith("NEXT_PUBLIC_") &&
      /(secret|password|token|private|service_role|database_url|email|session)/i.test(name),
    ),
  );
  if (privateValues.size === 0) return;

  const matches = [];
  async function walk(directory) {
    let entries;
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch (error) {
      if (error.code === "ENOENT") return;
      throw error;
    }

    for (const entry of entries) {
      const filePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await walk(filePath);
      } else if (entry.isFile() && (await stat(filePath)).size <= 80 * 1024 * 1024) {
        const contents = await readFile(filePath);
        if (contents.includes(0)) continue;
        const text = contents.toString("utf8");
        for (const [name, value] of privateValues) {
          if (text.includes(value)) matches.push({ name, filePath });
        }
      }
    }
  }

  await walk(path.resolve(".next"));
  await walk(path.resolve(".open-next"));
  if (matches.length) {
    for (const match of matches) {
      console.error(`Private environment value found in build artifact: ${match.name} (${path.relative(process.cwd(), match.filePath)})`);
    }
    throw new Error("Cloudflare build contains private environment values.");
  }
  console.info("Verified that no private environment values are present in .next or .open-next.");
}

const result = await new Promise((resolve) => {
  child.once("error", (error) => resolve({ code: 1, error }));
  child.once("close", (code, signal) => resolve({ code: signal ? 1 : code ?? 1 }));
});

if (result.error) {
  console.error("Could not start the OpenNext Cloudflare build:", result.error.message);
}

try {
  const dropped = await dropCachedReads(path.resolve(".open-next"));
  console.info(`Left ${dropped} cached database reads from this machine out of the deploy.`);
  await sanitizeGeneratedEnvironment();
  await assertNoPrivateValuesInArtifacts();
} catch (error) {
  console.error("Cloudflare artifact check failed:", error.message);
  process.exitCode = 1;
}

if (!process.exitCode) process.exitCode = result.code;
