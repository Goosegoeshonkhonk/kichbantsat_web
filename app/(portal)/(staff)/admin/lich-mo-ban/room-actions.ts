"use server";

import { revalidatePath } from "next/cache";
import type { RoomResult } from "@/contracts/room";
import { createRoom, deleteRoom, updateRoom } from "@/modules/booking";
import { requireRole } from "@/lib/auth/require-role";

/** `values` gives the admin their own words back after an error: React clears a form once its action ends. */
export type RoomActionState = { error?: string; values?: { name: string; capacity: string } };

const ERRORS: Record<Extract<RoomResult, { ok: false }>["reason"], string> = {
  invalid: "Chưa lưu được. Kiểm tra tên và sức chứa (1 đến 50 người), rồi tải lại trang nếu vẫn lỗi.",
  duplicate: "Cơ sở này đã có phòng tên đó.",
  too_small: "Phòng đang gắn với ca hoặc mẫu tuần cần nhiều chỗ hơn. Đổi ca hoặc mẫu đó trước.",
  in_use: "Phòng đã gắn với ca hoặc mẫu tuần nên không xoá được. Bạn có thể đổi tên phòng.",
};

function finish(result: RoomResult, values?: RoomActionState["values"]): RoomActionState {
  if (!result.ok) return { error: ERRORS[result.reason], values };
  revalidatePath("/admin/lich-mo-ban");
  return {};
}

const read = (formData: FormData) => ({ name: String(formData.get("name") ?? ""), capacity: String(formData.get("capacity") ?? "") });

export async function addRoom(_previous: RoomActionState, formData: FormData): Promise<RoomActionState> {
  const principal = await requireRole("admin.enter");
  const values = read(formData);
  return finish(await createRoom({ locationId: String(formData.get("locationId") ?? ""), name: values.name, capacity: Number(values.capacity) }, principal.staffId), values);
}

export async function editRoom(_previous: RoomActionState, formData: FormData): Promise<RoomActionState> {
  const principal = await requireRole("admin.enter");
  const roomId = String(formData.get("roomId") ?? "");
  const values = read(formData);
  if (formData.get("intent") === "delete") return finish(await deleteRoom(roomId, principal.staffId));
  return finish(await updateRoom({ roomId, name: values.name, capacity: Number(values.capacity) }, principal.staffId), values);
}
