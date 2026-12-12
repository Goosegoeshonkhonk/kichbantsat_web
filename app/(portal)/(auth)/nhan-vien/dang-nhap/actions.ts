"use server";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { attemptLogin, resolveLoginEmail, safeNextPath, signOutThisDevice } from "@/modules/identity";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = await resolveLoginEmail(String(formData.get("login") ?? ""));
  const result = await attemptLogin({ email, password: formData.get("password") });
  if (!result.ok) return { error: result.error };
  const next = formData.get("next");
  redirect(safeNextPath(typeof next === "string" ? next : null));
}

export async function logout(): Promise<void> {
  const supabase = await createServerSupabase();
  await signOutThisDevice(supabase.auth);
  redirect("/");
}
