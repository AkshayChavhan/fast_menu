import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo";

// Login, signup and the cart pages stay crawlable: they carry noindex, which a
// crawler can only obey if it may read the page.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/dashboard", "/admin", "/waiter/", "/kitchen", "/onboarding"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
