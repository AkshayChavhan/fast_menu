import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo";
import { SITE_PAGES } from "@/lib/site-pages";

// The public site only. Restaurants' menus are found from their own links.
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", ...SITE_PAGES.map((p) => p.href), "/get-started"];
  return paths.map((path) => ({ url: `${SITE_URL}${path}` }));
}
