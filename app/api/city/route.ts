import { NextResponse } from "next/server";
import { CITY_COOKIE } from "@/lib/city";
import { CITY_OPTIONS } from "@/contracts/city";

export async function POST(request: Request) {
  const form = await request.formData();
  const city = form.get("city");
  if (typeof city !== "string" || !CITY_OPTIONS.some((option) => option === city)) {
    return new Response("Thành phố không hợp lệ", { status: 400 });
  }

  const requestUrl = new URL(request.url);
  const referer = request.headers.get("referer");
  let destination = "/";
  if (referer) {
    try {
      const parsed = new URL(referer);
      const returnPath = parsed.pathname;
      if (returnPath.startsWith("/") && !returnPath.startsWith("//")) {
        for (const key of ["co-so","slot","dm","mode"]) parsed.searchParams.delete(key);
        destination = `${returnPath}${parsed.search}`;
      }
    } catch {
      // Ignore malformed referrers and return to the site home page.
    }
  }

  const response = NextResponse.redirect(new URL(destination, requestUrl), 303);
  response.headers.set("location", destination);
  response.cookies.set(CITY_COOKIE, city, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 180,
    path: "/",
    sameSite: "lax",
    secure: requestUrl.protocol === "https:",
  });
  return response;
}
