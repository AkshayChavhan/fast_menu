import { jsonLd } from "@/lib/seo";

// Structured data for search engines. It is data, never run.
export function JsonLd({ data }: Readonly<{ data: unknown }>) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
