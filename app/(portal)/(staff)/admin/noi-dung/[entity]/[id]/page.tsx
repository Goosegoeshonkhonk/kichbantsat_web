import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/require-role";
import { CONTENT_ENTITY_TYPES, getAdminContentRecord } from "@/modules/content";
import styles from "@/ui/ops.module.css";
import { ContentEditor } from "../../ContentEditor";
import { supabaseEnv } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Sửa nội dung", robots: { index: false } };
type Props = PageProps<"/admin/noi-dung/[entity]/[id]">;

async function ContentRecord({ entity, id, result, preview }: { entity: string; id: string; result?: string; preview: boolean }) {
  await requireRole("admin.enter");
  if (!CONTENT_ENTITY_TYPES.includes(entity as (typeof CONTENT_ENTITY_TYPES)[number])) notFound();
  const data = await getAdminContentRecord(entity as (typeof CONTENT_ENTITY_TYPES)[number], id);
  if (!data) notFound();
  const { url, key } = supabaseEnv();
  return <ContentEditor {...data} result={result} preview={preview} supabaseUrl={url} publishableKey={key} />;
}

export default async function ContentRecordPage({ params, searchParams }: Props) {
  const [{ entity, id }, query] = await Promise.all([params, searchParams]);
  const result = Array.isArray(query.result) ? query.result[0] : query.result;
  const previewValue = Array.isArray(query.preview) ? query.preview[0] : query.preview;
  return <Suspense fallback={<main className={styles.main}>Đang tải nội dung…</main>}><ContentRecord entity={entity} id={id} result={result} preview={previewValue === "1"} /></Suspense>;
}
