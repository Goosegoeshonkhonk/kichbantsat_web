/**
 * Normalises a Vietnamese mobile number to 10 digits starting with 0 (AC-01).
 * Accepts spaces, dots, dashes and brackets, and the +84 / 84 country prefix. Returns null otherwise.
 */
export function normalizeVnPhone(input: string): string | null {
  const compact = input.trim().replace(/[\s.\-()]/g, "");
  if (!/^\+?\d+$/.test(compact)) return null;
  const digits = compact.replace(/^\+/, "");
  const local = digits.startsWith("84") && digits.length === 11 ? `0${digits.slice(2)}` : digits;
  if (compact.startsWith("+") && !digits.startsWith("84")) return null;
  return /^0\d{9}$/.test(local) ? local : null;
}
