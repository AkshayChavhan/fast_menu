import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/seo";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

// The public site, login and the signed-in screens. Not preloaded: the guest
// menu never uses it.
const outfit = Outfit({
  subsets: ["latin", "latin-ext"],
  variable: "--font-outfit",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "fast_menu — QR Digital Menus for Hospitality",
  description:
    "Mobile-first QR menus for hotels, restaurants, cafés & bars. Photos, allergens, instant edits, upsell pairings and multi-language — no reprints.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "fast_menu",
  },
  icons: {
    icon: [{ url: "/icon-32.png", sizes: "32x32", type: "image/png" }],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#ea580c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // `lang`/`dir` are corrected per-locale on public menus by DocumentLocale,
    // which writes them before the first paint — so React must accept whatever
    // it finds on this element rather than re-asserting "en".
    // The theme script may add "light" or "dark" to <html> before React
    // hydrates; suppressHydrationWarning (already needed for lang/dir) covers it.
    <html lang="en" dir="ltr" className={`${inter.variable} ${outfit.variable}`} suppressHydrationWarning>
      <head>
        {/* A guest's saved light/dark choice, applied before the first paint. */}
        <script
          // Executes from the server HTML only; React never runs it again (the
          // same trick as components/menu/DocumentLocale.tsx).
          type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="font-sans">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
