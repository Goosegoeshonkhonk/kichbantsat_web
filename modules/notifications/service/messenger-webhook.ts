import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { timingSafeEqual } from "node:crypto";
import { withService } from "@/db/client";
import { messengerReferralLinks } from "@/db/schema";
import { encryptMessengerPsid, hashMessengerReferralToken, parseMessengerWebhook, verifyMessengerSignature } from "./messenger-crypto";

const MESSAGING_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_WEBHOOK_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_FUTURE_SKEW_MS = 5 * 60 * 1000;

export function isMessengerReferralReady(env: NodeJS.ProcessEnv = process.env) {
  return env.MESSENGER_REFERRALS_ENABLED === "1"
    && Boolean(env.MESSENGER_APP_SECRET && env.MESSENGER_APP_SECRET.length >= 16)
    && Boolean(env.MESSENGER_VERIFY_TOKEN && env.MESSENGER_VERIFY_TOKEN.length >= 32)
    && Boolean(env.MESSENGER_PSID_ENCRYPTION_KEY && /^[a-f0-9]{64}$/i.test(env.MESSENGER_PSID_ENCRYPTION_KEY));
}

function sameSecret(received: string | null, expected: string | undefined) {
  if (!received || !expected || expected.length < 32 || expected.length > 256) return false;
  const left = Buffer.from(received);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function verifyMessengerWebhookRequest(url: URL, verifyToken: string | undefined) {
  const mode = url.searchParams.get("hub.mode");
  const challenge = url.searchParams.get("hub.challenge");
  const token = url.searchParams.get("hub.verify_token");
  if (!verifyToken || verifyToken.length < 32 || verifyToken.length > 256) return { status: 503, challenge: null };
  if (mode !== "subscribe" || !challenge || challenge.length > 256 || !sameSecret(token, verifyToken)) {
    return { status: 403, challenge: null };
  }
  return { status: 200, challenge };
}

export async function processMessengerWebhook(rawBody: string, signature: string | null, appSecret: string | undefined, encryptionKey: string | undefined) {
  if (!appSecret || appSecret.length < 16) return { status: 503, message: "Messenger webhook is not configured" };
  if (!verifyMessengerSignature(rawBody, signature, appSecret)) return { status: 401, message: "Invalid signature" };

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return { status: 400, message: "Invalid JSON" };
  }

  const events = parseMessengerWebhook(payload);
  if (events.referrals.length > 0 && (!encryptionKey || !/^[a-f0-9]{64}$/i.test(encryptionKey))) {
    return { status: 503, message: "Messenger storage is not configured" };
  }

  const now = Date.now();
  await withService(async (tx) => {
    for (const event of events.referrals) {
      const occurredAt = event.occurredAt.getTime();
      if (occurredAt < now - MAX_WEBHOOK_AGE_MS || occurredAt > now + MAX_FUTURE_SKEW_MS) continue;
      const encrypted = encryptMessengerPsid(event.psid, encryptionKey);
      if (!encrypted) continue;
      const tokenHash = hashMessengerReferralToken(event.referralToken);
      const [link] = await tx.select({ id: messengerReferralLinks.id, psidHash: messengerReferralLinks.psidHash })
        .from(messengerReferralLinks)
        .where(and(eq(messengerReferralLinks.tokenHash, tokenHash), gt(messengerReferralLinks.expiresAt, event.occurredAt)));
      if (!link || (link.psidHash && link.psidHash !== encrypted.hash)) continue;

      await tx.update(messengerReferralLinks).set({
        psidHash: encrypted.hash,
        psidCiphertext: encrypted.ciphertext,
        psidIv: encrypted.iv,
        psidAuthTag: encrypted.authTag,
        messagingWindowExpiresAt: sql`greatest(coalesce(${messengerReferralLinks.messagingWindowExpiresAt}, ${new Date(0)}), ${new Date(occurredAt + MESSAGING_WINDOW_MS)})`,
        linkedAt: sql`coalesce(${messengerReferralLinks.linkedAt}, ${event.occurredAt})`,
      }).where(and(
        eq(messengerReferralLinks.id, link.id),
        gt(messengerReferralLinks.expiresAt, event.occurredAt),
        link.psidHash ? eq(messengerReferralLinks.psidHash, encrypted.hash) : isNull(messengerReferralLinks.psidHash),
      ));
    }

    for (const event of events.inbound) {
      const occurredAt = event.occurredAt.getTime();
      if (occurredAt < now - MAX_WEBHOOK_AGE_MS || occurredAt > now + MAX_FUTURE_SKEW_MS) continue;
      const encrypted = encryptMessengerPsid(event.psid, encryptionKey);
      if (!encrypted) continue;
      await tx.update(messengerReferralLinks).set({
        messagingWindowExpiresAt: sql`greatest(coalesce(${messengerReferralLinks.messagingWindowExpiresAt}, ${new Date(0)}), ${new Date(occurredAt + MESSAGING_WINDOW_MS)})`,
      }).where(and(
        eq(messengerReferralLinks.psidHash, encrypted.hash),
        gt(messengerReferralLinks.expiresAt, event.occurredAt),
      ));
    }
  });
  return { status: 200, message: "EVENT_RECEIVED" };
}
