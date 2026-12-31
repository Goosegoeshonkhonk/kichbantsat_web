import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const REFERRAL_TOKEN_BYTES = 32;
const PSID_PATTERN = /^[0-9]{1,128}$/;

export type MessengerEncryptedPsid = {
  hash: string;
  ciphertext: string;
  iv: string;
  authTag: string;
};

function keyFromHex(value: string | undefined) {
  if (!value || !/^[a-f0-9]{64}$/i.test(value)) return null;
  return Buffer.from(value, "hex");
}

export function createMessengerReferralToken() {
  const token = randomBytes(REFERRAL_TOKEN_BYTES).toString("base64url");
  return { token, tokenHash: createHash("sha256").update(token).digest("hex") };
}

export function hashMessengerReferralToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createMessengerReferralUrl(baseUrl: string | null | undefined, token: string) {
  if (!baseUrl || token.length < 40 || token.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(token)) return null;
  try {
    const source = new URL(baseUrl);
    if (source.protocol !== "https:") return null;
    let url: URL;
    const host = source.hostname.toLowerCase();
    if (["m.me", "www.m.me"].includes(host)) {
      url = source;
    } else if (["facebook.com", "www.facebook.com"].includes(host)) {
      const pageHandle = source.pathname.match(/^\/([a-zA-Z0-9.]{1,75})\/?$/)?.[1];
      const pageId = source.pathname === "/profile.php" ? source.searchParams.get("id") : null;
      const target = pageHandle ?? (pageId && /^\d{5,30}$/.test(pageId) ? pageId : null);
      if (!target || target.toLowerCase() === "profile.php") return null;
      url = new URL(`https://m.me/${encodeURIComponent(target)}`);
    } else {
      return null;
    }
    url.search = "";
    url.hash = "";
    url.searchParams.set("ref", token);
    return url.toString();
  } catch {
    return null;
  }
}

export function verifyMessengerSignature(rawBody: string, signature: string | null, appSecret: string | undefined) {
  if (!signature || !appSecret || appSecret.length < 16 || !/^sha256=[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest();
  const received = Buffer.from(signature.slice(7), "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export function encryptMessengerPsid(psid: string, encryptionKeyHex: string | undefined): MessengerEncryptedPsid | null {
  const key = keyFromHex(encryptionKeyHex);
  if (!key || !PSID_PATTERN.test(psid)) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(psid, "utf8"), cipher.final()]);
  const indexKey = createHmac("sha256", key).update("kbs-messenger-psid-index-v1").digest();
  return {
    hash: createHmac("sha256", indexKey).update(psid, "utf8").digest("hex"),
    ciphertext: ciphertext.toString("base64url"),
    iv: iv.toString("base64url"),
    authTag: cipher.getAuthTag().toString("base64url"),
  };
}

export function decryptMessengerPsid(value: MessengerEncryptedPsid, encryptionKeyHex: string | undefined) {
  const key = keyFromHex(encryptionKeyHex);
  if (!key) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(value.iv, "base64url"));
    decipher.setAuthTag(Buffer.from(value.authTag, "base64url"));
    const psid = Buffer.concat([
      decipher.update(Buffer.from(value.ciphertext, "base64url")),
      decipher.final(),
    ]).toString("utf8");
    return PSID_PATTERN.test(psid) ? psid : null;
  } catch {
    return null;
  }
}

export type MessengerReferralEvent = { psid: string; referralToken: string; occurredAt: Date };
export type MessengerInboundEvent = { psid: string; occurredAt: Date };

function safeRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function getSenderId(value: unknown) {
  const sender = safeRecord(value)?.sender;
  const id = safeRecord(sender)?.id;
  return typeof id === "string" && PSID_PATTERN.test(id) ? id : null;
}

function getEventDate(value: unknown) {
  const timestamp = safeRecord(value)?.timestamp;
  if (typeof timestamp !== "number" || !Number.isSafeInteger(timestamp) || timestamp < 1_000_000_000_000) return null;
  const occurredAt = new Date(timestamp);
  return Number.isNaN(occurredAt.getTime()) ? null : occurredAt;
}

export function parseMessengerWebhook(payload: unknown) {
  const body = safeRecord(payload);
  const entries = Array.isArray(body?.entry) ? body.entry : [];
  const referrals: MessengerReferralEvent[] = [];
  const inbound: MessengerInboundEvent[] = [];

  for (const entryValue of entries) {
    const entry = safeRecord(entryValue);
    const messaging = Array.isArray(entry?.messaging) ? entry.messaging : [];
    for (const eventValue of messaging) {
      const event = safeRecord(eventValue);
      const psid = getSenderId(eventValue);
      const occurredAt = getEventDate(eventValue);
      if (!event || !psid || !occurredAt) continue;

      const message = safeRecord(event.message);
      const isEcho = message?.is_echo === true;
      const referral = safeRecord(event.referral);
      const referralToken = referral?.ref;
      if (!isEcho && typeof referralToken === "string" && /^[a-zA-Z0-9_-]{40,64}$/.test(referralToken)) {
        referrals.push({ psid, referralToken, occurredAt });
      }
      if (!isEcho && message) inbound.push({ psid, occurredAt });
    }
  }
  return { referrals, inbound };
}
