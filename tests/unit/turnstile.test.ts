import { describe, expect, it, vi } from "vitest";
import { verifyBookingTurnstile } from "@/modules/booking/service/turnstile";

describe("Turnstile booking verification", () => {
  it("accepts only a successful booking challenge for the configured hostname", async () => {
    const fetcher = vi.fn(async () => Response.json({ success: true, action: "booking", hostname: "shop.example" }));
    await expect(verifyBookingTurnstile({ token: "single-use-token", secret: "server-secret", expectedHostname: "shop.example", fetcher })).resolves.toBe(true);
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("rejects missing configuration, failed challenges, other actions, and other hostnames", async () => {
    const fetcher = vi.fn(async () => Response.json({ success: true, action: "login", hostname: "shop.example" }));
    await expect(verifyBookingTurnstile({ token: "token", secret: undefined, expectedHostname: "shop.example", fetcher })).resolves.toBe(false);
    await expect(verifyBookingTurnstile({ token: "token", secret: "secret", expectedHostname: "shop.example", fetcher })).resolves.toBe(false);
    await expect(verifyBookingTurnstile({ token: "token", secret: "secret", expectedHostname: undefined, fetcher })).resolves.toBe(false);
    expect(fetcher).toHaveBeenCalledOnce();
    const wrongHostname = vi.fn(async () => Response.json({ success: true, action: "booking", hostname: "other.example" }));
    await expect(verifyBookingTurnstile({ token: "token", secret: "secret", expectedHostname: "shop.example", fetcher: wrongHostname })).resolves.toBe(false);
    const failedChallenge = vi.fn(async () => Response.json({ success: false, hostname: "shop.example" }));
    await expect(verifyBookingTurnstile({ token: "token", secret: "secret", expectedHostname: "shop.example", fetcher: failedChallenge })).resolves.toBe(false);
  });

  it("rejects incomplete verification results", async () => {
    for (const result of [{success:true, action:"booking"}, {success:true, hostname:"shop.example"}]) {
      expect(await verifyBookingTurnstile({token:"token",secret:"test",expectedHostname:"shop.example",fetcher:async()=>Response.json(result)})).toBe(false);
    }
  });

  it("does not call Cloudflare for an empty or oversized token", async () => {
    const fetcher = vi.fn();
    await expect(verifyBookingTurnstile({ token: "", secret: "secret", expectedHostname: "shop.example", fetcher })).resolves.toBe(false);
    await expect(verifyBookingTurnstile({ token: "x".repeat(2049), secret: "secret", expectedHostname: "shop.example", fetcher })).resolves.toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
