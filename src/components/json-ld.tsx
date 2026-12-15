import { jsonLd } from "@/lib/site";

/** Structured data for search engines. Pass one schema.org object or an array of them. */
export function JsonLd({ data }: { data: object | object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(data)} />;
}
