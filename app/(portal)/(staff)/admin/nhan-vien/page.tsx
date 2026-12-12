import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";
import { listStaffAccounts, listStaffLocations } from "@/modules/identity";
import styles from "@/ui/ops.module.css";
import { StaffManager } from "./StaffManager";

export const metadata: Metadata = { title: "Tài khoản nhân viên", robots: { index: false } };

async function StaffAdmin({ searchParams }: { searchParams: Promise<{ coSo?: string | string[] }> }) {
  await requireRole("admin.enter");
  const query = await searchParams;
  const locationId = typeof query.coSo === "string" && /^[0-9a-f-]{36}$/i.test(query.coSo) ? query.coSo : undefined;
  const [staff, locations] = await Promise.all([listStaffAccounts(locationId), listStaffLocations()]);
  return <main className={styles.main}><p className={styles.kicker}>QUẢN TRỊ · TÀI KHOẢN</p><h1>Nhân viên</h1><p className={styles.copy}>Admin tạo username và mật khẩu ban đầu, gán vai trò và cơ sở. Tài khoản bị khoá sẽ không đăng nhập được.</p><StaffManager locations={locations} staff={staff} selectedLocationId={locationId ?? ""} /></main>;
}

export default function StaffAdminPage(props: PageProps<"/admin/nhan-vien">) { return <Suspense fallback={null}><StaffAdmin searchParams={props.searchParams} /></Suspense>; }
