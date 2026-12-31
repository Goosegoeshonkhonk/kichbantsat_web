import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createMessengerReferralToken,
  createMessengerReferralUrl,
  decryptMessengerPsid,
  encryptMessengerPsid,
  parseMessengerWebhook,
  verifyMessengerSignature,
} from "@/modules/notifications/service/messenger-crypto";

const key = "5a".repeat(32);

describe("Messenger referral security", () => {
  it("creates an opaque short-lived referral token and a safe m.me URL", () => {
    const referral = createMessengerReferralToken();
    expect(referral.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(referral.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(createMessengerReferralUrl("https://www.facebook.com/kichbansat", referral.token)).toBe(`https://m.me/kichbansat?ref=${referral.token}`);
    expect(createMessengerReferralUrl("https://evil.example/kichbansat", referral.token)).toBeNull();
    expect(createMessengerReferralUrl("http://m.me/kichbansat", referral.token)).toBeNull();
  });

  it("authenticates webhook signatures and rejects altered payloads", () => {
    const body = '{"object":"page"}';
    const appSecret = "meta-app-secret-long-enough";
    const signature = `sha256=${createHmac("sha256", appSecret).update(body).digest("hex")}`;
    expect(verifyMessengerSignature(body, signature, appSecret)).toBe(true);
    expect(verifyMessengerSignature(`${body} `, signature, appSecret)).toBe(false);
    expect(verifyMessengerSignature(body, null, appSecret)).toBe(false);
  });

  it("encrypts PSIDs with authenticated encryption and stable keyed lookup hashes", () => {
    const encrypted = encryptMessengerPsid("1234567890123456", key);
    expect(encrypted).not.toBeNull();
    expect(encrypted?.ciphertext).not.toContain("1234567890123456");
    expect(decryptMessengerPsid(encrypted!, key)).toBe("1234567890123456");
    expect(encryptMessengerPsid("1234567890123456", key)?.hash).toBe(encrypted?.hash);
    expect(decryptMessengerPsid(encrypted!, "ab".repeat(32))).toBeNull();
    expect(encryptMessengerPsid("not-a-psid", key)).toBeNull();
  });

  it("extracts only valid inbound referral events", () => {
    const now = Date.now();
    const referralToken = createMessengerReferralToken().token;
    const parsed = parseMessengerWebhook({
      object: "page",
      entry: [{
        messaging: [
          { sender: { id: "12345" }, timestamp: now, referral: { ref: referralToken }, message: { mid: "m1", text: "Xin chào" } },
          { sender: { id: "23456" }, timestamp: now, referral: { ref: "bad token" }, message: { mid: "m2", text: "Hello" } },
          { sender: { id: "34567" }, timestamp: now, message: { mid: "m3", is_echo: true, text: "Echo" } },
        ],
      }],
    });
    expect(parsed.referrals).toHaveLength(1);
    expect(parsed.referrals[0]).toMatchObject({ psid: "12345", referralToken });
    expect(parsed.inbound).toEqual([{ psid: "12345", occurredAt: new Date(now) }, { psid: "23456", occurredAt: new Date(now) }]);
  });
});
