"use client";

import { publishDraftAction, undoPublishAction } from "./actions";
import styles from "@/ui/ops.module.css";

type Props = {
  entityType: string;
  entityId: string;
  canPublish: boolean;
  canUndo: boolean;
};

export function ContentPublishControls({ entityType, entityId, canPublish, canUndo }: Props) {
  return <section className={styles.actions}>
    <form action={publishDraftAction}>
      <input type="hidden" name="entityType" value={entityType} />
      <input type="hidden" name="entityId" value={entityId} />
      <button className={`${styles.button} ${styles.primary}`} disabled={!canPublish}>Đăng thay đổi</button>
    </form>
    <form action={undoPublishAction}>
      <input type="hidden" name="entityType" value={entityType} />
      <input type="hidden" name="entityId" value={entityId} />
      <button className={styles.button} disabled={!canUndo}>Hoàn tác lần đăng gần nhất</button>
    </form>
  </section>;
}
