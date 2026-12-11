"use server";

import { revalidatePath } from "next/cache";
import { staffAccountSchema } from "@/contracts/staff";
import { requireRole } from "@/lib/auth/require-role";
import { createStaffAccount, resetStaffPassword, setStaffAccountActive } from "@/modules/identity";

export type StaffActionState = { error?: string; message?: string };

export async function createStaffAction(_previous: StaffActionState, formData: FormData): Promise<StaffActionState> {
  const principal = await requireRole("admin.enter");
  const parsed = staffAccountSchema.safeParse({ username: formData.get("username"), name: formData.get("name"), password: formData.get("password"), role: formData.get("role"), locationId: formData.get("locationId") ?? "" });
  if (!parsed.success) return { error: "Kiểm tra username, tên, mật khẩu và cơ sở." };
  try {
    const result = await createStaffAccount(parsed.data, principal.staffId);
    if (!result.ok) return { error: "Username đã được dùng hoặc không thể tạo tài khoản." };
  } catch {
    return { error: "Chưa tạo được tài khoản. Kiểm tra kết nối Auth và thử lại." };
  }
  revalidatePath("/admin/nhan-vien");
  return { message: `Đã tạo tài khoản ${parsed.data.username}. Hãy gửi username và mật khẩu ban đầu cho nhân viên qua kênh an toàn.` };
}

export async function resetStaffPasswordAction(formData: FormData): Promise<void> {
  const principal = await requireRole("admin.enter");
  const staffId = String(formData.get("staffId") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(staffId) || password.length < 10 || password.length > 128) return;
  await resetStaffPassword(staffId, password, principal.staffId);
  revalidatePath("/admin/nhan-vien");
}

export async function toggleStaffAction(formData: FormData): Promise<void> {
  const principal = await requireRole("admin.enter");
  const staffId = String(formData.get("staffId") ?? "");
  const active = formData.get("active") === "true";
  if (!/^[0-9a-f-]{36}$/i.test(staffId)) return;
  await setStaffAccountActive(staffId, active, principal.staffId);
  revalidatePath("/admin/nhan-vien");
}
