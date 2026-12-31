import { readdir, rm } from "node:fs/promises";
import path from "node:path";

/**
 * OpenNext copies .next/cache/fetch-cache into its output, and `deploy` uploads every file to KV as
 * the new build's cache. That folder also holds what earlier dev servers and test runs read from
 * the dev database, under the same keys production uses. So each deploy spent about 40 of the
 * account's 1,000 daily KV writes, and could put demo content on the production site for a day.
 *
 * The Worker fills its own cache on the first visits; only the prerendered pages need uploading.
 * Returns how many cached reads were removed.
 */
export async function dropCachedReads(outputDirectory) {
  const directory = path.join(outputDirectory, "cache", "__fetch");
  let entries;
  try {
    entries = await readdir(directory, { recursive: true, withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return 0;
    throw error;
  }
  await rm(directory, { recursive: true });
  return entries.filter((entry) => entry.isFile()).length;
}
