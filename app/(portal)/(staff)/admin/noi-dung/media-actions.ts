"use server";

import { requireRole } from "@/lib/auth/require-role";
import { abortMediaUpload, completeMediaUpload, createMediaUploadTargets } from "@/modules/content";

export async function createMediaUploadTargetsAction(input: { name: string; alt: string; width: number; height: number }) {
  const actor = await requireRole("admin.enter");
  return createMediaUploadTargets(input, actor.staffId);
}

export async function completeMediaUploadAction(mediaId: string) {
  const actor = await requireRole("admin.enter");
  return completeMediaUpload(mediaId, actor.staffId);
}

export async function abortMediaUploadAction(mediaId: string) {
  const actor = await requireRole("admin.enter");
  return abortMediaUpload(mediaId, actor.staffId);
}
