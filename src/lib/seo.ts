// What search engines and link previews read. Every address here is absolute and
// on the real domain, so a preview build or an old host never names itself as
// the canonical one.

import type { Metadata } from "next";

import { originFromEnv } from "@/lib/site";

export const SITE_URL = originFromEnv() ?? "https://menu.makemeonline.in";
export const SITE_NAME = "fast_menu";

export const OG_IMAGE = { url: "/og", width: 1200, height: 630, alt: "fast_menu: QR menus and table ordering" };

/** Title, description, canonical address and share tags for one public page. */
export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, type: "website", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}

/** JSON for a ld+json script tag. "<" is escaped so no text can close the tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
