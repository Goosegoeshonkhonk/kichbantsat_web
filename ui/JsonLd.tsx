/** Structured data for search engines. Nothing renders when the page has none, as on preview sites. */
export function JsonLd({ data }: { data: object | null }) {
  return data && (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
  );
}
