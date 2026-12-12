import "server-only";

type SiteverifyResult = { success?: unknown; action?: unknown; hostname?: unknown };
type SiteverifyFetch = typeof fetch;

export async function verifyBookingTurnstile(input: {
  token: string;
  secret: string | undefined;
  expectedHostname: string | undefined;
  fetcher?: SiteverifyFetch;
}) {
  if (!input.secret || !input.expectedHostname || !input.token || input.token.length > 2048) return false;
  const body = new URLSearchParams({ secret: input.secret, response: input.token });
  try {
    const response = await (input.fetcher ?? fetch)("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return false;
    const result = await response.json() as SiteverifyResult;
    return result.success === true
      && (result.action === undefined || result.action === "booking")
      && (result.hostname === undefined || result.hostname === input.expectedHostname);
  } catch {
    return false;
  }
}
