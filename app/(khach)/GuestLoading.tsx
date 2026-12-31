/**
 * Holds the page's place while slow data loads. Next.js sends the status code as soon as a Suspense
 * fallback renders, so call notFound() before rendering this one, and never put a loading.tsx above a
 * page that can answer 404 (app/(khach)/loading.tsx made every unknown address answer 200).
 */
export default function GuestLoading() {
  return <main aria-busy="true" aria-label="Đang mở hồ sơ" style={{ minHeight: "100svh" }} />;
}
