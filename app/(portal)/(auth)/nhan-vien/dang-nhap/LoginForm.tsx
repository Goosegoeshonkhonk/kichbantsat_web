"use client";

import { useActionState } from "react";
import styles from "@/ui/ops.module.css";
import { login, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string | null }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={formAction} className={styles.fields}>
      {next && <input type="hidden" name="next" value={next} />}
      <label className={styles.field}>
        Username hoặc email
        <input name="login" type="text" autoComplete="username" required />
      </label>
      <label className={styles.field}>
        Mật khẩu
        <input name="password" type="password" autoComplete="current-password" required minLength={8} />
      </label>
      <p className={styles.error} aria-live="polite">
        {state.error}
      </p>
      <div className={styles.actions}>
        <button type="submit" className={`${styles.button} ${styles.primary}`} disabled={pending}>
          {pending ? "Đang đăng nhập…" : "Đăng nhập"}
        </button>
      </div>
    </form>
  );
}
