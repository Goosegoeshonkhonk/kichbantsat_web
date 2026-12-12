# OpenNext / Cloudflare compatibility notes

Checked 11/12/2026 with Next.js 16.4.6, `@opennextjs/cloudflare` 1.20.20, Wrangler 4.172.1.

## Cache Components

OpenNext emits a build warning that `cacheComponents: true` is not fully supported on Cloudflare. Local preview also showed Next.js's warning about Cache Components and the Workerd `setTimeout()` implementation. Keep `cacheComponents` and `partialPrefetching` disabled for the current Cloudflare target.

Public database-backed content uses Next's `unstable_cache` with a 24-hour TTL and the `content` tag. Publishing calls `revalidateTag("content", { expire: 0 })` so published content is invalidated immediately. The OpenNext build and local preview succeeded with this fallback. The full publish → cache invalidation → fresh page E2E still needs to run against the current database schema and then on a real Cloudflare preview Worker.

Revisit Cache Components after upstream support is released and a focused Worker test covers initial render, repeated reads, concurrent routes, tag invalidation, and hydration. Tracking references: [OpenNext PR #1318](https://github.com/opennextjs/opennextjs-cloudflare/pull/1318), [OpenNext release notes](https://github.com/opennextjs/opennextjs-cloudflare/releases).

## Queue Durable Object

OpenNext config binds `NEXT_CACHE_DO_QUEUE` to `DOQueueHandler`. Wrangler `deploy --dry-run` recognizes the binding and the generated worker exports the handler. `wrangler dev` warns that its internal Durable Object queues do not work in local development and logs a missing-class warning at startup; therefore local preview does not verify queued revalidation. Production behavior remains unverified until a Cloudflare preview Worker can be deployed.

## Worker build and middleware

The local Wrangler dry-run bundles 2,860 KiB gzip. OpenNext build warns that Node.js middleware support on Cloudflare is experimental. The current preview returns `200` for `/api/health` (`db: ok`), `/`, and public content routes, but this does not prove production Cron, queue, custom-domain, or deployment behavior.

## JavaScript budget

The Next.js 16.4.6 Turbopack analyzer reports 258.7 KiB for the initial client graph on `/`, with 245.0 KiB attributed to Next.js modules and about 14 KiB to application modules. Direct gzip measurement of scripts referenced by the generated home HTML is 143.0 KiB; the 404 route is 141.6 KiB. The required 100 KiB gate is still unmet. Removing small application dependencies alone cannot close the gap; keep the gate off and get an architecture decision before changing the threshold.
