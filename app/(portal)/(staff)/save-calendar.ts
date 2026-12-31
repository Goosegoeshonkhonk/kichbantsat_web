"use server";
import { requireRole } from "@/lib/auth/require-role";
import { editCalendar } from "@/modules/booking";
import { revalidatePath } from "next/cache";
import type { CalendarEdit } from "@/contracts/calendar";
export async function saveCalendar(edit: CalendarEdit) {
  const user = await requireRole("portal.enter");
  const error = await editCalendar(user.staffId, edit);
  if (!error) {
    revalidatePath("/nhan-vien/dang-ky-ca");
    revalidatePath("/admin/xep-ca");
    revalidatePath("/nhan-vien");
  }
  return error;
}
