import type { MessageChannel, MessageRequest, SendResult } from "../domain/channel";

type EsmsResponse = { CodeResult?: string | number; SMSID?: string; ErrorMessage?: string };

function callbackUrl(env: NodeJS.ProcessEnv) {
  const token = env.ESMS_CALLBACK_TOKEN?.trim();
  const siteUrl = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!token || token.length < 32 || token.length > 256 || !siteUrl) return undefined;
  try {
    const url = new URL("/api/notifications/esms/callback", siteUrl);
    if (url.protocol !== "https:") return undefined;
    url.searchParams.set("token", token);
    return url.toString();
  } catch {
    return undefined;
  }
}

export function createEsmsChannel(env: NodeJS.ProcessEnv = process.env): MessageChannel {
  return {
    key: "sms",
    isConfigured: () => Boolean(env.ESMS_API_KEY && env.ESMS_SECRET_KEY && env.ESMS_BRAND_NAME && callbackUrl(env)),
    async send(request: MessageRequest): Promise<SendResult> {
      if (!this.isConfigured()) throw new Error("eSMS is not configured");
      const response = await fetch("https://rest.esms.vn/MainService.svc/json/SendMultipleMessage_V4_post_json/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          ApiKey: env.ESMS_API_KEY,
          SecretKey: env.ESMS_SECRET_KEY,
          Brandname: env.ESMS_BRAND_NAME,
          Phone: request.to,
          Content: request.text,
          SmsType: "2",
          IsUnicode: "1",
          Sandbox: env.ESMS_SANDBOX === "1" ? "1" : "0",
          RequestId: request.idempotencyKey.slice(0, 50),
          CallbackUrl: callbackUrl(env),
        }),
      });
      if (!response.ok) throw new Error(`eSMS HTTP ${response.status}`);
      const result = await response.json() as EsmsResponse;
      const code = String(result.CodeResult ?? "");
      if (code !== "100" && code !== "124") throw new Error(`eSMS ${code || "error"}: ${result.ErrorMessage ?? "send rejected"}`);
      return { providerMessageId: result.SMSID };
    },
  };
}
