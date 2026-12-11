"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/require-role";
import { setAutomationEnabled, updateAutomationTemplate } from "@/modules/notifications";

export async function toggleAutomation(formData: FormData) {
  const principal = await requireRole("admin.enter");
  const key = String(formData.get("key") ?? "");
  const enabled = formData.get("enabled") === "true";
  if (!/^[a-z0-9_]{3,64}$/.test(key)) return;
  await setAutomationEnabled(key, enabled, principal.staffId);
  revalidatePath("/admin/tu-dong-hoa");
}

export async function saveAutomationTemplate(formData: FormData) {
  const principal = await requireRole("admin.enter");
  const key = String(formData.get("key") ?? "");
  const template = String(formData.get("template") ?? "");
  if (!/^[a-z0-9_]{3,64}$/.test(key)) return;
  await updateAutomationTemplate(key, template, principal.staffId);
  revalidatePath("/admin/tu-dong-hoa");
}
