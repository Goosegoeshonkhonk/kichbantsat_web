import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { supabaseEnv } from "./env";

/** Supabase client bound to the request's cookies, for Server Components, Server Actions and routes. */
export async function createServerSupabase() {
  // The client checks token expiry with Date.now(); connection() keeps this out of any prerender
  // (Cache Components treats the current time as request-time data).
  await connection();
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, which cannot set cookies; proxy.ts refreshes the session.
        }
      },
    },
  });
}

/** The verified id of the signed-in Supabase user, or null. getClaims() checks the JWT signature. */
export async function getAuthUserId(): Promise<string | null> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
}
