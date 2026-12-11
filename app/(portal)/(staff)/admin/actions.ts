"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/require-role";
import { resolveBookingContact } from "@/modules/booking";

export async function resolveBookingAction(formData: FormData): Promise<void> {
  const principal = await requireRole("admin.enter");
  const bookingId = String(formData.get("bookingId") ?? "");
  const decision = formData.get("decision");
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || (decision !== "confirm" && decision !== "cancel")) return;
  await resolveBookingContact(bookingId, principal.staffId, decision);
  revalidatePath("/admin");
}
