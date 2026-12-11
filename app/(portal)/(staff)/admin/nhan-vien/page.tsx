import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";
import { listStaffAccounts, listStaffLocations } from "@/modules/identity";
import styles from "@/ui/ops.module.css";
import { StaffManager } from "./StaffManager";

export const metadata: Metadata = { title: "Tài khoản nhân viên", robots: { index: false } };

async function StaffAdmin() {
  await requireRole("admin.enter");
  const [staff, locations] = await Promise.all([listStaffAccounts(), listStaffLocations()]);
  return <main className={styles.main}><p className={styles.kicker}>QUẢN TRỊ · TÀI KHOẢN</p><h1>Nhân viên</h1><p className={styles.copy}>Admin tạo username và mật khẩu ban đầu, gán vai trò và cơ sở. Tài khoản bị khoá sẽ không đăng nhập được.</p><StaffManager locations={locations} staff={staff} /></main>;
}

export default function StaffAdminPage() { return <Suspense fallback={null}><StaffAdmin /></Suspense>; }
