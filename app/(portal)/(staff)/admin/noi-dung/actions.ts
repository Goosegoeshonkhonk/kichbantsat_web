"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/require-role";
import { createAdminContentEntity, parseAdminContentForm, publishContentDraft, saveContentDraft, undoLastContentPublish, type ContentEntityType } from "@/modules/content";

function isEntityType(value: string): value is ContentEntityType {
  return ["scenario", "news", "page", "faq", "location", "site_settings"].includes(value);
}

function detailPath(entity: string, id: string, result: string) {
  return `/admin/noi-dung/${encodeURIComponent(entity)}/${encodeURIComponent(id)}?result=${encodeURIComponent(result)}`;
}

export async function createContentAction(formData: FormData): Promise<void> {
  const actor = await requireRole("admin.enter");
  const entityType = String(formData.get("entityType") ?? "");
  if (!isEntityType(entityType) || entityType === "site_settings") redirect("/admin/noi-dung?result=invalid");
  const entityId = await createAdminContentEntity(entityType, actor.staffId);
  revalidatePath("/admin/noi-dung");
  redirect(detailPath(entityType, entityId, "draft-created"));
}

export async function saveDraftAction(formData: FormData): Promise<void> {
  const actor = await requireRole("admin.enter");
  const entityType = String(formData.get("entityType") ?? "");
  const entityId = String(formData.get("entityId") ?? "");
  if (!isEntityType(entityType) || !entityId) redirect("/admin/noi-dung?result=invalid");
  const parsed = parseAdminContentForm(entityType, formData);
  if (!parsed.ok) redirect(detailPath(entityType, entityId, parsed.error));
  const saved = await saveContentDraft(entityType, entityId, parsed.data, actor.staffId);
  revalidatePath("/admin/noi-dung");
  redirect(detailPath(entityType, entityId, saved ? "draft-saved" : "not-found"));
}

export async function publishDraftAction(formData: FormData): Promise<void> {
  const actor = await requireRole("admin.enter");
  const entityType = String(formData.get("entityType") ?? "");
  const entityId = String(formData.get("entityId") ?? "");
  if (!isEntityType(entityType) || !entityId) redirect("/admin/noi-dung?result=invalid");
  const published = await publishContentDraft(entityType, entityId, actor.staffId);
  if (published) revalidateTag("content", { expire: 0 });
  revalidatePath("/admin/noi-dung");
  redirect(detailPath(entityType, entityId, published ? "published" : "publish-failed"));
}

export async function undoPublishAction(formData: FormData): Promise<void> {
  const actor = await requireRole("admin.enter");
  const entityType = String(formData.get("entityType") ?? "");
  const entityId = String(formData.get("entityId") ?? "");
  if (!isEntityType(entityType) || !entityId) redirect("/admin/noi-dung?result=invalid");
  const undone = await undoLastContentPublish(entityType, entityId, actor.staffId);
  if (undone) revalidateTag("content", { expire: 0 });
  revalidatePath("/admin/noi-dung");
  redirect(detailPath(entityType, entityId, undone ? "undone" : "undo-failed"));
}
