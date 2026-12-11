import "server-only";
import { createClient } from "@supabase/supabase-js";

export function createStorageAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Thiếu cấu hình Supabase Storage phía máy chủ.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
