import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

export default defineCloudflareConfig({
  // KV instead of R2 (spec A-1): R2 cannot be enabled without a payment method, and the demo runs on
  // Workers Free. Staleness is decided by the D1 tag cache, so KV's eventual consistency does not
  // delay a published change. See the 12/12 ruling in docs/notes/dot-0-so-quyet-dinh.md.
  incrementalCache: kvIncrementalCache,
  queue: doQueue,
  tagCache: d1NextTagCache,
  // Cache interception is incompatible with the app's Cache Components/PPR setup.
  enableCacheInterception: false,
});
