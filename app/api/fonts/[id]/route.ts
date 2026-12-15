import { readFont } from "@/modules/content";

export async function GET(_request: Request, { params }: RouteContext<"/api/fonts/[id]">) {
  const font = await readFont((await params).id);
  if (!font) return new Response(null, { status: 404 });
  return new Response(font.bytes, { headers: {
    "Content-Type": "font/" + font.format,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
  }});
}
