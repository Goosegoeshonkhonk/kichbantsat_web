"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/require-role";
import { publicBookingSchema } from "@/contracts/booking";
import { manageMatch, exportSession, recordBookingDeposit, setBookingDepositExempt, updateSlotAssignments, updateSlotGroupChatUrl } from "@/modules/booking";

export type OpsActionState = { error?: string; message?: string; warning?: { slotId: string; scenarioId: string; guideId: string; roomId: string } };

export async function saveAssignments(_previous: OpsActionState, formData: FormData): Promise<OpsActionState> {
  const principal = await requireRole("admin.enter");
  const slotId = String(formData.get("slotId") ?? "");
  const scenarioId = String(formData.get("scenarioId") ?? "");
  const guideId = String(formData.get("guideId") ?? "");
  const roomId = String(formData.get("roomId") ?? "");
  const confirmShortGuideGap = formData.get("confirmShortGuideGap") === "true";
  if (![slotId, scenarioId, guideId, roomId].every((value) => /^[0-9a-f-]{36}$/i.test(value))) return { error: "Chọn hồ sơ, người dẫn và phòng." };
  const result = await updateSlotAssignments({ slotId, scenarioId, guideId, roomId, confirmShortGuideGap }, principal.staffId);
  if (!result.ok && result.reason === "short_guide_gap_confirmation_required") return { warning: { slotId, scenarioId, guideId, roomId } };
  if (!result.ok) return { error: result.reason === "overlap" ? "Không thể gán: ca này chồng giờ với lịch người dẫn hoặc phòng khác." : "Không lưu được. Kiểm tra hồ sơ, thời lượng, sức chứa hoặc trạng thái ca." };
  revalidatePath(`/admin/ca/${slotId}`);
  revalidatePath("/admin/xep-ca");
  revalidatePath("/nhan-vien/dang-ky-ca");
  revalidatePath("/nhan-vien");
  return { message: "Đã lưu phân công." };
}

export async function addDeposit(_previous: OpsActionState, formData: FormData): Promise<OpsActionState> {
  const principal = await requireRole("admin.enter");
  const bookingId = String(formData.get("bookingId") ?? "");
  const slotId = String(formData.get("slotId") ?? "");
  const amount = Number(formData.get("amount"));
  const method = formData.get("method");
  const note = String(formData.get("note") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || !/^[0-9a-f-]{36}$/i.test(slotId)) return { error: "Booking hoặc ca không hợp lệ. Tải lại trang rồi thử lại." };
  if (!Number.isInteger(amount) || amount <= 0 || amount > 1_000_000_000) return { error: "Nhập số tiền cọc nguyên dương, tối đa 1 tỷ đồng." };
  if (!["cash", "transfer", "other"].includes(String(method))) return { error: "Chọn hình thức nhận cọc hợp lệ." };
  if (note.length > 500) return { error: "Ghi chú không được dài quá 500 ký tự." };
  const recorded = await recordBookingDeposit({ bookingId, amount, method: method as "cash" | "transfer" | "other", note }, principal.staffId);
  if (!recorded) return { error: "Chưa ghi được cọc. Ca có thể đã xuất hoặc booking không còn hiệu lực; hãy tải lại để kiểm tra." };
  revalidatePath(`/admin/ca/${slotId}`);
  return { message: "Đã ghi nhận tiền cọc." };
}

export async function depositExemption(_previous: OpsActionState, formData: FormData): Promise<OpsActionState> {
  const principal = await requireRole("admin.enter");
  const bookingId = String(formData.get("bookingId") ?? "");
  const slotId = String(formData.get("slotId") ?? "");
  const rawExempt = formData.get("exempt");
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || !/^[0-9a-f-]{36}$/i.test(slotId)) return { error: "Booking hoặc ca không hợp lệ. Tải lại trang rồi thử lại." };
  if (rawExempt !== "true" && rawExempt !== "false") return { error: "Trạng thái miễn cọc không hợp lệ." };
  const exempt = rawExempt === "true";
  const updated = await setBookingDepositExempt(bookingId, exempt, principal.staffId);
  if (!updated) return { error: "Chưa đổi được trạng thái cọc. Ca có thể đã xuất hoặc booking không còn hiệu lực; hãy tải lại để kiểm tra." };
  revalidatePath(`/admin/ca/${slotId}`);
  return { message: exempt ? "Đã miễn cọc cho booking này." : "Đã bỏ miễn cọc." };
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

export async function editMatch(_: OpsActionState, form: FormData):Promise<OpsActionState>{
  const principal=await requireRole("admin.enter");
  const value=(k:string)=>String(form.get(k)??"").trim();
  const slot=value("slotId"),action=value("action"),expected=value("expected");
  if(!/^[a-f0-9-]{36}$/i.test(slot))return {error:"Ca không hợp lệ."};
  let ok=false;
  if(action==="member"){
    const parsed=publicBookingSchema.safeParse({mode:"join",locationId:slot,scenarioId:slot,slotId:slot,
      name:value("name"),phone:value("phone"),contactChannel:value("channel"),playerCount:value("count"),
      npcRequested:false,costumeRequested:false,consent:true});
    if(!parsed.success)return {error:"Kiểm tra tên, liên hệ và số người."};
    const b=parsed.data;
    ok=await manageMatch(slot,{action,id:value("id"),name:b.name,phone:b.phone,channel:b.contactChannel!,count:b.playerCount,expected},principal.staffId);
  }else if(action==="note" && value("note").length<=180){
    ok=await manageMatch(slot,{action,note:value("note")},principal.staffId);
  }else if(action==="close"||action==="reopen"||(action==="cancel" && value("confirm")==="on")){
    ok=await manageMatch(slot,{action,expected},principal.staffId);
  }
  revalidatePath("/admin/ca/"+slot);
  revalidatePath("/ghep-keo");
  revalidatePath("/");
  return ok?{message:"Đã cập nhật kèo."}:{error:"Chưa cập nhật. Kiểm tra chỗ trống, liên hệ trùng hoặc tiền cọc trước khi hủy. Tải lại nếu kèo đã thay đổi."};
}
