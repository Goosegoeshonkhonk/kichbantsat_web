import type { MessageChannel, MessageRequest, SendResult } from "../domain/channel";

type TelegramResponse = { ok?: boolean; description?: string; result?: { message_id?: number } };

export function createTelegramChannel(env: NodeJS.ProcessEnv = process.env): MessageChannel {
  return {
    key: "telegram",
    isConfigured: () => Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_OPERATIONS_CHAT_ID),
    async send(request: MessageRequest): Promise<SendResult> {
      if (!this.isConfigured()) throw new Error("Telegram is not configured");
      const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({ chat_id: request.to, text: request.text }),
      });
      const result = await response.json() as TelegramResponse;
      if (!response.ok || !result.ok) throw new Error(`Telegram ${response.status}: ${result.description ?? "send rejected"}`);
      return { providerMessageId: result.result?.message_id === undefined ? undefined : String(result.result.message_id) };
    },
  };
}
