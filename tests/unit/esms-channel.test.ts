import { afterEach, describe, expect, it, vi } from "vitest";
import { createEsmsChannel } from "@/modules/notifications/integrations/esms";

const env: NodeJS.ProcessEnv = {
  NODE_ENV: "test",
  APP_ENV: "local",
  ESMS_API_KEY: "test-api-key",
  ESMS_SECRET_KEY: "test-secret-key",
  ESMS_BRAND_NAME: "KICHBANSAT",
  ESMS_CALLBACK_TOKEN: "a-test-callback-token-that-is-at-least-thirty-two-characters-long",
  NEXT_PUBLIC_SITE_URL: "https://example.test",
};

afterEach(() => vi.unstubAllGlobals());

describe("eSMS channel", () => {
  it("sends the stable outbox idempotency key and authenticated HTTPS callback URL", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ CodeResult: "100", SMSID: "sms-1" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetch);
    const channel = createEsmsChannel(env);

    expect(channel.isConfigured()).toBe(true);
    await expect(channel.send({ to: "0900000000", text: "Nhắc lịch", idempotencyKey: "kbs-stable-event-key" }))
      .resolves.toEqual({ providerMessageId: "sms-1" });

    const body = JSON.parse(fetch.mock.calls[0][1].body as string) as { RequestId: string; CallbackUrl: string };
    const callback = new URL(body.CallbackUrl);
    expect(body.RequestId).toBe("kbs-stable-event-key");
    expect(callback.protocol).toBe("https:");
    expect(callback.pathname).toBe("/api/notifications/esms/callback");
    expect(callback.searchParams.get("token")).toBe(env.ESMS_CALLBACK_TOKEN);
  });

  it("stays disabled without an HTTPS callback destination", () => {
    expect(createEsmsChannel({ ...env, NEXT_PUBLIC_SITE_URL: "http://example.test" }).isConfigured()).toBe(false);
  });
});
