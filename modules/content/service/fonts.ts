import { createHash } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { withService, type Db } from "@/db/client";
import { auditLog, typography, webFonts } from "@/db/schema";
import { defaults, presets, validateFont, validFontId, type FontPair } from "@/contracts/fonts";

export async function fontSettings(tx: Db) {
  const [row] = await tx.select().from(typography).where(eq(typography.id, 1));
  return row ?? { ...defaults, revision: 0 };
}

export function fontLibrary() {
  return withService(async tx => ({
    current: await fontSettings(tx),
    list: await tx.select({ id: webFonts.id, label: webFonts.label }).from(webFonts).orderBy(webFonts.label),
  }));
}

export async function readFont(id: string) {
  if (!validFontId(id)) return null;
  return withService(async tx => {
    const [row] = await tx.select({ encoded: webFonts.encoded, format: webFonts.format })
      .from(webFonts).where(eq(webFonts.id, id));
    return row ? { bytes: new Uint8Array(Buffer.from(row.encoded, "base64")), format: row.format } : null;
  });
}

export function importFont(actorStaffId: string, fileName: string, bytes: Uint8Array) {
  const format = validateFont(bytes);
  if (!format || !fileName.toLowerCase().endsWith("." + format)) return null;
  const label = fileName.replace(/\.[^.]+$/, "").replace(/[^\p{L}\p{M}\d ._-]/gu, "").trim().slice(0, 70) || "Phông mới";
  const digest = createHash("sha256").update(bytes).digest("hex");
  return withService(async tx => {
    const columns = { id: webFonts.id, label: webFonts.label };
    const [created] = await tx.insert(webFonts).values({
      label, digest, format, encoded: Buffer.from(bytes).toString("base64"), createdBy: actorStaffId,
    }).onConflictDoNothing().returning(columns);
    if (!created) return (await tx.select(columns).from(webFonts).where(eq(webFonts.digest, digest)))[0];
    await tx.insert(auditLog).values({actorStaffId, source:"portal", tableName:"web_fonts", rowId:created.id, action:"import", after:{label,format}});
    return created;
  });
}

export function saveFonts(actorStaffId: string, pair: FontPair, revision: number) {
  return withService(async tx => {
    const ids = [...new Set([pair.heading, pair.body].filter(id => !presets.some(p => p.id === id)))];
    if (ids.some(id => !validFontId(id))) return false;
    if (ids.length && (await tx.select({id:webFonts.id}).from(webFonts).where(inArray(webFonts.id,ids))).length !== ids.length) return false;
    await tx.insert(typography).values(defaults).onConflictDoNothing();
    const before = await fontSettings(tx);
    const [after] = await tx.update(typography).set({heading: pair.heading, body: pair.body, revision:revision+1})
      .where(and(eq(typography.id,1),eq(typography.revision,revision))).returning();
    if (!after) return false;
    await tx.insert(auditLog).values({actorStaffId,source:"portal",tableName:"typography",rowId:"1",action:"publish",before,after});
    return true;
  });
}
