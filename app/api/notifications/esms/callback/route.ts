import { processEsmsCallback } from "@/modules/notifications";

const HEADERS = { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" };

export async function GET(request: Request) {
  const result = await processEsmsCallback(new URL(request.url));
  return new Response(result.message, { status: result.status, headers: HEADERS });
}
