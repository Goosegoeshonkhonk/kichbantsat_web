"use server";

import { bookingLookupSchema } from "@/contracts/booking";
import { getBookingLookupClientKey } from "@/lib/auth/booking-lookup-client-key";
import { issueBookingAccessToken } from "@/modules/booking";

export type LookupState = { error?: string; result?: { code: string; token: string } };

export async function lookupBooking(_previous: LookupState, formData: FormData): Promise<LookupState> {
  if (String(formData.get("website") ?? "").trim()) return { error: "Không tìm thấy yêu cầu. Kiểm tra thông tin rồi thử lại." };
  const parsed = bookingLookupSchema.safeParse({ code: formData.get("code"), phone: formData.get("phone") });
  if (!parsed.success) return { error: "Mã giữ chỗ hoặc số điện thoại chưa đúng." };
  const clientKey = await getBookingLookupClientKey();
  const token = await issueBookingAccessToken(parsed.data.code, parsed.data.phone, clientKey);
  if (!token) return { error: "Không tìm thấy yêu cầu hoặc đã thử tra cứu quá nhiều lần. Kiểm tra thông tin rồi thử lại sau." };
  return { result: { code: parsed.data.code, token } };
}
