"use server";

import { publicBookingSchema } from "@/contracts/booking";
import { getBookingSubmitClientKey } from "@/lib/auth/booking-lookup-client-key";
import { createPublicBooking, verifyBookingTurnstile } from "@/modules/booking";

export type BookingActionState = { error?: string; success?: { code: string; token: string } };

export async function submitBooking(_previous: BookingActionState, formData: FormData): Promise<BookingActionState> {
  if (String(formData.get("website") ?? "").trim()) return { error: "Không thể gửi yêu cầu lúc này. Vui lòng thử lại." };
  const parsed = publicBookingSchema.safeParse({
    locationId: formData.get("locationId"),
    scenarioId: formData.get("scenarioId"),
    slotId: formData.get("slotId"),
    name: formData.get("name"),
    phone: formData.get("phone"),
    playerCount: formData.get("playerCount"),
    npcRequested: formData.get("npcRequested") === "on",
    costumeRequested: formData.get("costumeRequested") === "on",
    consent: formData.get("consent") === "on",
  });
  if (!parsed.success) return { error: "Kiểm tra lại thông tin, số điện thoại và xác nhận liên hệ trước khi gửi." };
  const turnstileToken = String(formData.get("cf-turnstile-response") ?? "");
  if (!await verifyBookingTurnstile({ token: turnstileToken, secret: process.env.TURNSTILE_SECRET_KEY, expectedHostname: process.env.TURNSTILE_EXPECTED_HOSTNAME })) {
    return { error: "Chưa xác minh được yêu cầu. Hãy thử lại phần xác minh rồi gửi lại." };
  }
  const result = await createPublicBooking(parsed.data, await getBookingSubmitClientKey());
  if (!result.ok) {
    if (result.reason === "rate_limited") return { error: "Bạn đã gửi nhiều yêu cầu trong thời gian ngắn. Vui lòng đợi 15 phút rồi thử lại." };
    if (result.reason === "full") return { error: "Ca vừa hết chỗ hoặc không còn phù hợp. Hãy chọn ca khác." };
    if (result.reason === "unavailable") return { error: "Cơ sở, hồ sơ hoặc ca này không còn mở. Tải lại trang để xem lịch mới." };
    return { error: "Số người hoặc add-on không phù hợp với lựa chọn. Vui lòng kiểm tra lại." };
  }
  return { success: { code: result.code, token: result.token } };
}
