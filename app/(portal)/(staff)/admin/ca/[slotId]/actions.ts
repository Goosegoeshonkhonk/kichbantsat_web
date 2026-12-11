"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/require-role";
import { exportSession, recordBookingDeposit, setBookingDepositExempt, updateSlotAssignments, updateSlotGroupChatUrl } from "@/modules/booking";

export type OpsActionState = { error?: string; message?: string };

export async function saveAssignments(_previous: OpsActionState, formData: FormData): Promise<OpsActionState> {
  const principal = await requireRole("admin.enter");
  const slotId = String(formData.get("slotId") ?? "");
  const scenarioId = String(formData.get("scenarioId") ?? "");
  const guideId = String(formData.get("guideId") ?? "");
  const roomId = String(formData.get("roomId") ?? "");
  if (![slotId, scenarioId, guideId, roomId].every((value) => /^[0-9a-f-]{36}$/i.test(value))) return { error: "Chọn hồ sơ, người dẫn và phòng." };
  const ok = await updateSlotAssignments({ slotId, scenarioId, guideId, roomId }, principal.staffId);
  if (!ok) return { error: "Không lưu được. Kiểm tra hồ sơ, thời lượng, sức chứa, hoặc trùng lịch người dẫn/phòng." };
  revalidatePath(`/admin/ca/${slotId}`);
  return { message: "Đã lưu phân công." };
}

export async function addDeposit(formData: FormData): Promise<void> {
  const principal = await requireRole("admin.enter");
  const bookingId = String(formData.get("bookingId") ?? "");
  const slotId = String(formData.get("slotId") ?? "");
  const amount = Number(formData.get("amount"));
  const method = formData.get("method");
  const note = String(formData.get("note") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || !/^[0-9a-f-]{36}$/i.test(slotId) || !Number.isInteger(amount) || !["cash", "transfer", "other"].includes(String(method))) return;
  await recordBookingDeposit({ bookingId, amount, method: method as "cash" | "transfer" | "other", note }, principal.staffId);
  revalidatePath(`/admin/ca/${slotId}`);
}

export async function depositExemption(formData: FormData): Promise<void> {
  const principal = await requireRole("admin.enter");
  const bookingId = String(formData.get("bookingId") ?? "");
  const slotId = String(formData.get("slotId") ?? "");
  const exempt = formData.get("exempt") === "true";
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || !/^[0-9a-f-]{36}$/i.test(slotId)) return;
  await setBookingDepositExempt(bookingId, exempt, principal.staffId);
  revalidatePath(`/admin/ca/${slotId}`);
}

export async function exportSessionAction(_previous: OpsActionState, formData: FormData): Promise<OpsActionState> {
  const principal = await requireRole("admin.enter");
  const slotId = String(formData.get("slotId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(slotId)) return { error: "Ca không hợp lệ." };
  const result = await exportSession(slotId, principal.staffId);
  if (!result.ok) return { error: result.reason === "conditions" ? "Ca chưa đủ 5 điều kiện để xuất." : "Ca không còn khả dụng." };
  revalidatePath(`/admin/ca/${slotId}`);
  revalidatePath("/nhan-vien");
  return { message: `Đã xuất ca ${result.code}.` };
}

export async function saveGroupChatUrl(_previous: OpsActionState, formData: FormData): Promise<OpsActionState> {
  const principal = await requireRole("admin.enter");
  const slotId = String(formData.get("slotId") ?? "");
  const url = String(formData.get("groupChatUrl") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(slotId)) return { error: "Ca không hợp lệ." };
  if (url && (url.length > 2000 || !/^https:\/\//i.test(url))) return { error: "Dán đường dẫn nhóm bắt đầu bằng https:// (tối đa 2.000 ký tự)." };
  const saved = await updateSlotGroupChatUrl(slotId, url || null, principal.staffId);
  if (!saved) return { error: "Không lưu được đường dẫn. Hãy kiểm tra đường dẫn https:// hợp lệ." };
  revalidatePath(`/admin/ca/${slotId}`);
  revalidatePath("/nhan-vien");
  return { message: url ? "Đã lưu đường dẫn nhóm chat." : "Đã xoá đường dẫn nhóm chat." };
}
