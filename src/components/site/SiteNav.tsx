"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { SITE_PAGES } from "@/lib/site-pages";

// A row of links on a wide screen. On a phone the same list opens from a button.
export function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        className="menu-button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="site-links"
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
        </svg>
      </button>
      <nav
        id="site-links"
        className={open ? "links open" : "links"}
        aria-label="Main"
        onKeyDown={(e) => e.key === "Escape" && close()}
      >
        {SITE_PAGES.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            aria-current={pathname === p.href ? "page" : undefined}
            onClick={close}
          >
            {p.label}
          </Link>
        ))}
        <Link href="/login" className="menu-login" onClick={close}>
          Login
        </Link>
      </nav>
    </>
  );
}
