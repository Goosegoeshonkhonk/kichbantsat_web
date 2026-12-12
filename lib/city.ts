import { cookies } from "next/headers";
import { CITY_OPTIONS } from "@/contracts/city";

export const CITY_COOKIE = "kbs-city";

export async function getSelectedCity(): Promise<string | null> {
  const selected = (await cookies()).get(CITY_COOKIE)?.value;
  if (!selected) return null;
  let decoded = selected;
  try {
    decoded = decodeURIComponent(selected);
  } catch {
    return null;
  }
  return CITY_OPTIONS.find((item) => item === decoded) ?? null;
}
