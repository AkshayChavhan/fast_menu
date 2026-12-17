// Fast Menu used to be served at these free addresses. Once NEXT_PUBLIC_SITE_URL names the real one
// (menu.makemeonline.in), next.config.ts forwards their pages there, keeping the path. Netlify and
// Vercel both build this repo, so one rule covers both.
export const OLD_HOSTS = ["fastmenu-app.netlify.app", "fast-menu-zeta.vercel.app"] as const;

// Every path except the API: a forwarded POST would reach the new address without its body, so a
// payment webhook still pointed at an old address must be answered there, not redirected.
const PAGES = "/:path((?!api/|api$).*)";

type Redirect = {
  source: string;
  has: { type: "host"; value: string }[];
  destination: string;
  permanent: boolean;
};

export function oldHostRedirects(siteUrl: string | undefined): Redirect[] {
  const target = siteUrl?.trim().replace(/\/+$/, "");
  if (!target) return [];
  let host: string;
  try {
    host = new URL(target).host;
  } catch {
    return [];
  }
  return OLD_HOSTS.filter((old) => old !== host).map((old) => ({
    source: PAGES,
    has: [{ type: "host", value: old.replace(/\./g, "\\.") }],
    destination: `${target}/:path`,
    // Temporary (307), so a change of plan is never stuck in visitors' browsers.
    permanent: false,
  }));
}
