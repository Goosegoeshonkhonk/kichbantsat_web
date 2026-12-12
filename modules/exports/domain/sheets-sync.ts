export type SheetsSyncType = "booking.upsert" | "session.upsert" | "booking.sheet-edit";
export type SheetsSyncValue = string | number | boolean | null;
export type SheetsSyncRecord = {
  sheet: "Bookings" | "Sessions";
  key: string;
  values: Record<string, SheetsSyncValue>;
};

export type UnsignedSheetsSyncEnvelope = {
  version: 1;
  eventId: string;
  type: SheetsSyncType;
  timestamp: number;
  records: SheetsSyncRecord[];
};

export type SheetsSyncEnvelope = UnsignedSheetsSyncEnvelope & { signature: string };

export type SheetsSyncConfigInput = {
  enabled?: string;
  url?: string;
  secret?: string;
};

export type SheetsSyncConfig = { url: string; secret: string };

export function parseSheetsSyncConfig(input: SheetsSyncConfigInput): SheetsSyncConfig | null {
  if (input.enabled !== "1") return null;
  const secret = input.secret?.trim() ?? "";
  const rawUrl = input.url?.trim() ?? "";
  if (secret.length < 32 || rawUrl.length > 500) return null;
  try {
    const url = new URL(rawUrl);
    if (
      url.protocol !== "https:" ||
      url.hostname !== "script.google.com" ||
      !/^\/macros\/s\/[^/]+\/exec$/.test(url.pathname) ||
      url.username || url.password || url.hash
    ) return null;
    return { url: url.toString(), secret };
  } catch {
    return null;
  }
}


