export type CronAuthorization = "authorized" | "unauthorized" | "unconfigured";

function sameSecret(actual: string, expected: string): boolean {
  let difference = actual.length ^ expected.length;
  const length = Math.max(actual.length, expected.length);
  for (let i = 0; i < length; i += 1) {
    difference |= (actual.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
  }
  return difference === 0;
}

export function authorizeCronRequest(request: Request): CronAuthorization {
  const secret = process.env.CRON_SECRET;
  if (!secret) return "unconfigured";
  return sameSecret(request.headers.get("authorization") ?? "", `Bearer ${secret}`) ? "authorized" : "unauthorized";
}
