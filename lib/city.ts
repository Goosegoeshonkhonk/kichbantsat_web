import { cookies } from "next/headers";
import { CITY_COOKIE, readCity } from "@/contracts/city";

export async function getSelectedCity(): Promise<string | null> {
  return readCity((await cookies()).get(CITY_COOKIE)?.value);
}
