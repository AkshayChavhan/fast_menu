import { SiteThemeToggle } from "@/components/SiteThemeToggle";
import Link from "next/link";

import { SiteNav } from "@/components/site/SiteNav";
import { SITE_PAGES } from "@/lib/site-pages";
import "./site.css";

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="site">
      <header className="top">
        <Link href="/" className="logo" aria-label="fast_menu home">
          fast_menu
        </Link>
        <SiteNav />
        <SiteThemeToggle />
        <Link href="/login" className="login">
          Login
        </Link>
        <Link href="/signup" className="btn small">
          Get started
        </Link>
      </header>
      <main>{children}</main>
      <footer className="bottom">
        <p>fast_menu: QR menus and table ordering for hotels, restaurants, cafés and bars.</p>
        <nav aria-label="Footer">
          {SITE_PAGES.map((p) => (
            <Link key={p.href} href={p.href}>
              {p.label}
            </Link>
          ))}
          <Link href="/get-started">How to start</Link>
          <Link href="/login">Login</Link>
        </nav>
        <p>© {new Date().getFullYear()} fast_menu. All rights reserved.</p>
      </footer>
    </div>
  );
}
