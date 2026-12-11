import { describe, expect, it, vi } from "vitest";
import { renderTemplate, sendWithFallback, type MessageChannel } from "@/modules/notifications";

describe("notification delivery primitives", () => {
  it("renders known values and rejects missing placeholders", () => {
    expect(renderTemplate("Mã {{code}} · {{playerCount}} người", { code: "KBS-12345678", playerCount: 5 })).toBe("Mã KBS-12345678 · 5 người");
    expect(() => renderTemplate("Xin chào {{name}}", {})).toThrow("Missing notification value: name");
  });

  it("skips unavailable channels and uses the first configured channel", async () => {
    const sms: MessageChannel = { key: "sms", isConfigured: () => false, send: vi.fn() };
    const telegram: MessageChannel = { key: "telegram", isConfigured: () => true, send: vi.fn().mockResolvedValue({ providerMessageId: "17" }) };
    const result = await sendWithFallback(["sms", "telegram"], [sms, telegram], {
      text: "ready", idempotencyKey: "event-1", recipientByChannel: { telegram: "-1001" },
    });
    expect(result?.channel).toBe("telegram");
    expect(sms.send).not.toHaveBeenCalled();
    expect(telegram.send).toHaveBeenCalledWith({ to: "-1001", text: "ready", idempotencyKey: "event-1" });
  });

  it("falls back after a channel error and does not fail if a later channel succeeds", async () => {
    const sms: MessageChannel = { key: "sms", isConfigured: () => true, send: vi.fn().mockRejectedValue(new Error("temporary")) };
    const telegram: MessageChannel = { key: "telegram", isConfigured: () => true, send: vi.fn().mockResolvedValue({}) };
    const result = await sendWithFallback(["sms", "telegram"], [sms, telegram], {
      text: "ready", idempotencyKey: "event-2", recipientByChannel: { sms: "0900000000", telegram: "-1001" },
    });
    expect(result?.channel).toBe("telegram");
    expect(sms.send).toHaveBeenCalledOnce();
  });
});
