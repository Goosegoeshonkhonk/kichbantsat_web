import type { ReactNode } from "react";

/** A collection label (Mới ra, Đang hot, Dễ nhập môn). Its colour comes from the shelf key in roleplay.css. */
export function CollectionTag({ shelf, children }: { shelf: string; children: ReactNode }) {
  return (
    <span className="collectionTag" data-shelf={shelf}>
      {children}
    </span>
  );
}
