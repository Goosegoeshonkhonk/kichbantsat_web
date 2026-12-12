import { requireRole } from "@/lib/auth/require-role";
import { createAdminCsvExport } from "@/modules/exports";

export async function GET(request: Request) {
  const actor = await requireRole("admin.enter");
  const params = new URL(request.url).searchParams;
  const result = await createAdminCsvExport({
    entity: params.get("entity") ?? "",
    fromDate: params.get("from") ?? "",
    toDate: params.get("to") ?? "",
    locationId: params.get("coSo") || undefined,
  }, actor.staffId);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400, headers: { "Cache-Control": "no-store" } });

  return new Response(`\uFEFF${result.csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${result.filename}"`,
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
