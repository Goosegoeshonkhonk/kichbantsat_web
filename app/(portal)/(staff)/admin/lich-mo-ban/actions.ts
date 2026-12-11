"use server";

import { revalidatePath } from "next/cache";
import { closeOpenSlot, createWeeklyTemplate, generateUpcomingSlots, setSlotTemplateActive } from "@/modules/booking";
import { requireRole } from "@/lib/auth/require-role";

export type ScheduleActionState = { error?: string; done?: boolean };

export async function addWeeklyTemplate(_previous: ScheduleActionState, formData: FormData): Promise<ScheduleActionState> {
  const principal = await requireRole("admin.enter");
  const locationId = String(formData.get("locationId") ?? "");
  const roomRaw = String(formData.get("roomId") ?? "");
  const scenarioRaw = String(formData.get("scenarioId") ?? "");
  const weekday = Number(formData.get("weekday"));
  const startTime = String(formData.get("startTime") ?? "");
  const durationMinutes = Number(formData.get("durationMinutes"));
  const seatsMax = Number(formData.get("seatsMax"));
  if (!locationId || !Number.isInteger(weekday) || !Number.isInteger(durationMinutes) || !Number.isInteger(seatsMax)) return { error: "Kiểm tra lại cơ sở, ngày và sức chứa." };
  const result = await createWeeklyTemplate({ locationId, roomId: roomRaw || null, scenarioId: scenarioRaw || null, weekday, startTime, durationMinutes, seatsMax }, principal.staffId);
  if (!result) return { error: "Không lưu được mẫu. Kiểm tra phòng, hồ sơ hỗ trợ, thời lượng và sức chứa." };
  revalidatePath("/admin/lich-mo-ban");
  return { done: true };
}

export async function generateSlotsAction(): Promise<void> {
  const principal = await requireRole("admin.enter");
  await generateUpcomingSlots(principal.staffId);
  revalidatePath("/admin/lich-mo-ban");
  revalidatePath("/dat-lich");
}

export async function toggleTemplateAction(formData: FormData): Promise<void> {
  const principal = await requireRole("admin.enter");
  const templateId = String(formData.get("templateId") ?? "");
  const active = formData.get("active") === "true";
  if (!/^[0-9a-f-]{36}$/i.test(templateId)) return;
  await setSlotTemplateActive(templateId, active, principal.staffId);
  revalidatePath("/admin/lich-mo-ban");
}

export async function closeSlotAction(formData: FormData): Promise<void> {
  const principal = await requireRole("admin.enter");
  const slotId = String(formData.get("slotId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(slotId)) return;
  await closeOpenSlot(slotId, principal.staffId);
  revalidatePath("/admin/lich-mo-ban");
  revalidatePath("/dat-lich");
}
