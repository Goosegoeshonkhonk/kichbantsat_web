import { submitBooking } from "@/app/(khach)/dat-lich/actions";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (
    !origin ||
    !URL.canParse(origin) ||
    new URL(origin).host !== request.headers.get("host") ||
    request.headers.get("x-kbs-form") !== "booking"
  )
    return new Response(null, { status: 403 });
  if (Number(request.headers.get("content-length")) > 32000) return new Response(null, { status: 413 });
  let data: FormData;
  try {
    data = await request.formData();
  } catch {
    return new Response(null, { status: 400 });
  }
  const result = await submitBooking({}, data);
  return Response.json(result, { status: result.error ? 400 : 200, headers: { "Cache-Control": "private, no-store" } });
}
