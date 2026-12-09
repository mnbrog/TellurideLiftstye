import { serializeJsonLd } from "@/lib/structured-data";

/**
 * Structured data for search engines. This is the one sanctioned use of
 * dangerouslySetInnerHTML: the payload is JSON, escaped by serializeJsonLd so
 * no string inside it can close the script tag (see the structured-data tests).
 */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
