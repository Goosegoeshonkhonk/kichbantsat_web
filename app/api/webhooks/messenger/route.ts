import { NextResponse } from "next/server";
import { isMessengerReferralReady, processMessengerWebhook, verifyMessengerWebhookRequest } from "@/modules/notifications";

const NO_STORE = { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" };

export async function GET(request: Request) {
  if (!isMessengerReferralReady()) return new Response("Webhook is not configured", { status: 503, headers: NO_STORE });
  const result = verifyMessengerWebhookRequest(new URL(request.url), process.env.MESSENGER_VERIFY_TOKEN);
  const body = result.status === 200 ? result.challenge ?? "" : result.status === 503 ? "Webhook is not configured" : "Forbidden";
  return new Response(body, {
    status: result.status,
    headers: NO_STORE,
  });
}

export async function POST(request: Request) {
  if (!isMessengerReferralReady()) return new Response("Webhook is not configured", { status: 503, headers: NO_STORE });
  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, "utf8") > 1_000_000) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413, headers: { "Cache-Control": "no-store" } });
  }
  const result = await processMessengerWebhook(
    rawBody,
    request.headers.get("x-hub-signature-256"),
    process.env.MESSENGER_APP_SECRET,
    process.env.MESSENGER_PSID_ENCRYPTION_KEY,
  );
  return new Response(result.message, { status: result.status, headers: NO_STORE });
}
