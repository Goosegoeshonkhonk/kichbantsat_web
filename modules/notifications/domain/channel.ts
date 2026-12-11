export type ChannelKey = "sms" | "telegram";
export type MessageRequest = { to: string; text: string; idempotencyKey: string };
export type SendResult = { providerMessageId?: string };

export interface MessageChannel {
  key: ChannelKey;
  isConfigured(): boolean;
  send(request: MessageRequest): Promise<SendResult>;
}

export function renderTemplate(template: string, values: Record<string, string | number>) {
  return template.replace(/\{\{([a-zA-Z][a-zA-Z0-9_]*)\}\}/g, (_match, key: string) => {
    const value = values[key];
    if (value === undefined) throw new Error(`Missing notification value: ${key}`);
    return String(value);
  });
}

export async function sendWithFallback(
  priority: string[],
  channels: MessageChannel[],
  request: Omit<MessageRequest, "to"> & { recipientByChannel: Partial<Record<ChannelKey, string>> },
) {
  const errors: string[] = [];
  for (const key of priority) {
    const channel = channels.find((candidate) => candidate.key === key);
    const to = request.recipientByChannel[key as ChannelKey];
    if (!channel || !channel.isConfigured() || !to) continue;
    try {
      const result = await channel.send({ to, text: request.text, idempotencyKey: request.idempotencyKey });
      return { channel: channel.key, result };
    } catch (error) {
      errors.push(`${channel.key}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (errors.length) throw new Error(errors.join("; "));
  return null;
}
