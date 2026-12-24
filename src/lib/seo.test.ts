import { describe, it, expect } from "vitest";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { SITE_URL, jsonLd, pageMetadata } from "@/lib/seo";

describe("seo", () => {
  it("lists only public pages, on the real domain", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain(`${SITE_URL}/pricing`);
    expect(urls.every((u) => u.startsWith(SITE_URL))).toBe(true);
    expect(urls.filter((u) => /dashboard|admin|login|\/m\//.test(u))).toEqual([]);
  });

  it("keeps crawlers out of the signed-in areas and names the sitemap", () => {
    const file = robots();
    expect(file.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(JSON.stringify(file.rules)).toContain("/dashboard");
  });

  it("gives a page its own canonical address and share title", () => {
    const meta = pageMetadata("/pricing", "Pricing", "Plans");
    expect(meta.alternates?.canonical).toBe("/pricing");
    expect(meta.openGraph?.title).toBe("Pricing");
  });

  it("cannot be closed early by a dish name", () => {
    expect(jsonLd({ name: "</script>" })).not.toContain("</script>");
  });
});
