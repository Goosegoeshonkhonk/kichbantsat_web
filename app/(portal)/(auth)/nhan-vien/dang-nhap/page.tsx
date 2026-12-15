import { InstallStaffApp } from "../../../PortalStatus";
import type { Metadata } from "next";
import { Suspense } from "react";
import styles from "@/ui/ops.module.css";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Đăng nhập", robots: { index: false } };

const NOTICES: Record<string, string> = {
  "khong-co-quyen": "Tài khoản này chưa được cấp quyền vào khu vực nhân viên.",
};

// searchParams are request-time data, so with Cache Components they are read inside <Suspense>.
async function LoginBody({ searchParams }: PageProps<"/nhan-vien/dang-nhap">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : null;
  const notice = typeof params.loi === "string" ? NOTICES[params.loi] : undefined;
  return (
    <>
      {notice && <p className={styles.notice}>{notice}</p>}
      <LoginForm next={next} />
    </>
  );
}

export default function LoginPage(props: PageProps<"/nhan-vien/dang-nhap">) {
  return (
    <main className={styles.center}>
      <section className={styles.card}>
        <p className={styles.kicker}>X Kịch Bản Sát · Cổng nội bộ</p>
        <h1>Đăng nhập</h1>
        <p className={styles.copy}>Đăng nhập bằng tài khoản admin cấp cho bạn.</p>
        <Suspense fallback={null}>
          <LoginBody {...props} />
        </Suspense>
      <InstallStaffApp /></section>
    </main>
  );
}
