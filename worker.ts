// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- OpenNext creates this module later in the build.
// @ts-ignore OpenNext creates this module later in the build.
import handler, { DOQueueHandler } from "./.open-next/worker.js";

// The OpenNext DO queue class must be re-exported from the custom Worker entrypoint.
export { DOQueueHandler };

type Env = {
  APP_ENV?: string;
  CRON_SECRET?: string;
  WORKER_SELF_REFERENCE: { fetch(request: Request): Promise<Response> };
};

type ScheduledEvent = { cron: string; scheduledTime: number };
type ExecutionContextLike = { waitUntil(promise: Promise<unknown>): void };
type RewriterElement = { getAttribute(name: string): string | null; remove(): void };
type Rewriter = {
  on(selector: string, handlers: { element(element: RewriterElement): void }): Rewriter;
  transform(response: Response): Response;
};
declare const HTMLRewriter: new () => Rewriter;

const SCRIPTLESS_GUEST_ROUTES = new Set([
  "/",
  "/chinh-sach-bao-mat",
  "/hoi-dap",
  "/ghep-keo",
  "/tu-van",
  "/dat-lich",
  "/doi-ngu-dm",
  "/huong-dan-tan-thu",
  "/bang-xep-hang",
  "/ve-chung-toi",
]);
const SCRIPTLESS_GUEST_PREFIXES = ["/kich-ban", "/co-so", "/tin-tuc", "/doi-ngu-dm"];

function shouldServeGuestWithoutClientBundle(pathname: string): boolean {
  return (
    SCRIPTLESS_GUEST_ROUTES.has(pathname) ||
    SCRIPTLESS_GUEST_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  );
}

function stripGuestClientBundles(response: Response): Response {
  if (!response.ok || !response.headers.get("content-type")?.toLowerCase().includes("text/html")) return response;
  return new HTMLRewriter()
    .on("script[src]", {
      element(element) {
        const src = element.getAttribute("src");
        if (src?.startsWith("/_next/static/chunks/")) element.remove();
      },
    })
    .transform(response);
}

const worker = {
  async fetch(...args: Parameters<typeof handler.fetch>) {
    const [request, env] = args;
    const preview = env.APP_ENV === "preview";
    if (preview && new URL(request.url).pathname === "/robots.txt")
      return new Response("User-agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain" } });
    const raw = await handler.fetch(...args);
    const response = preview ? new Response(raw.body, raw) : raw;
    if (preview) {
      response.headers.set("X-Robots-Tag", "noindex, nofollow");
      response.headers.set("Cache-Control", "private, no-store");
    }
    if (shouldServeGuestWithoutClientBundle(new URL(request.url).pathname)) {
      return stripGuestClientBundles(response);
    }
    return response;
  },

  scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContextLike) {
    if (!env.CRON_SECRET) {
      console.error("Scheduled Cron skipped: CRON_SECRET is not configured");
      return;
    }

    const request = new Request("http://worker-internal/api/cron/tick", {
      method: "POST",
      headers: { authorization: `Bearer ${env.CRON_SECRET}` },
    });

    ctx.waitUntil(
      env.WORKER_SELF_REFERENCE.fetch(request).then(async (response) => {
        if (!response.ok) {
          console.error("Scheduled Cron failed", {
            cron: event.cron,
            status: response.status,
          });
        }
        await response.body?.cancel();
      }),
    );
  },
};

export default worker;
