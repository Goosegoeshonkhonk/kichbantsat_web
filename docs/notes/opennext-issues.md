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

The `postgres` package publishes a `workerd` conditional export. Keep it in Next.js `serverExternalPackages` so OpenNext 1.20.20 can select that Workers entry instead of bundling the Node.js implementation. This fixed the missing sibling-module error during server bundling; `pnpm cf:build` completed successfully on 12/12/2026. See [OpenNext's workerd-specific package guidance](https://opennext.js.org/cloudflare/howtos/workerd).

## JavaScript budget

The Next.js 16.4.6 Turbopack analyzer reports 258.7 KiB for the initial client graph on `/`, with 245.0 KiB attributed to Next.js modules and about 14 KiB to application modules. Direct gzip measurement of scripts referenced by the generated home HTML is 143.0 KiB; the 404 route is 141.6 KiB. The required 100 KiB gate is still unmet. Removing small application dependencies alone cannot close the gap; keep the gate off and get an architecture decision before changing the threshold.

Fresh Cloudflare preview measurement on 12/12 after HTML rewriting: `/` and `/kich-ban` reference no external JavaScript chunks; `/dat-lich` references 10 modern-browser JavaScript files totaling 144.4 KiB gzip (the extra 38.6 KiB `nomodule` polyfill file is ignored by the project's supported browsers). The booking route still exceeds the 100 KiB limit. Do not enable the shared gate until its scope is explicit and the measured target routes satisfy it. Sentry now uses a dynamic import so the SDK is absent when `NEXT_PUBLIC_SENTRY_DSN` is unset; when configured, initialization starts asynchronously before hydration.

### Browser measurement, 12/12/2026

The numbers above estimate script payloads from HTML. Use actual browser transfers for the gate. `lighthouserc.json` audits `/` and `/dat-lich` three times on the local Worker, using the median and the agreed thresholds: performance ≥90, LCP ≤2,500 ms, script transfers ≤102,400 bytes. Reports stay in ignored `.lighthouseci/`; nothing is uploaded publicly. Run with `pnpm dlx @lhci/cli@0.16.1 autorun --config=lighthouserc.json` after starting the production Worker preview on port 8790.

Initial measured baseline (before the font/image/streaming changes):

| Route | Performance | LCP | Script bytes |
| --- | ---: | ---: | ---: |
| `/` | 90 | 3,655 | 2,171 |
| `/dat-lich` | 88 | 3,862 | 156,411 |

The homepage is not literally zero-script: inline streaming code still transfers. The booking measurement currently covers the real empty-availability state because dev has no active facilities. Repeat with representative facilities, slots, and Turnstile before accepting the booking budget. Do not remove interactive booking scripts or weaken the budget to make this audit pass.

### Static illustration sizing

Without an `IMAGES` binding, the OpenNext image endpoint serves the source unchanged. A responsive `srcset` pointing at that endpoint does not by itself reduce transferred image bytes. See [OpenNext image configuration](https://opennext.js.org/cloudflare/howtos/image).

`pnpm media:prepare` now generates four WebP theatre variants from the existing source, keeping its full composition and aspect ratio. The production build runs this step automatically. `ui/StoryTheatre.tsx` serves those static variants directly, so the hero does not depend on a billable image service. Uploaded/scenario imagery still needs verification with its media pipeline and production image configuration.

Fontsource weight entrypoints preserve `unicode-range`; the subset-only entrypoints do not. Use the weight entrypoints in `app/globals.css` so the browser can select character subsets without trying every face as a fallback.
