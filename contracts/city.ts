export const CITY_OPTIONS = [
  "Hà Nội",
  "Thành phố Hồ Chí Minh",
  "Hải Phòng",
  "Bắc Ninh",
] as const;

export const CITY_COOKIE = "kbs-city";

/** The city in the cookie's value, or null when it is missing, damaged or not one of ours. */
export function readCity(value: string | undefined): (typeof CITY_OPTIONS)[number] | null {
  if (!value) return null;
  try {
    const decoded = decodeURIComponent(value);
    return CITY_OPTIONS.find((city) => city === decoded) ?? null;
  } catch {
    return null;
  }
}
