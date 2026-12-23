import { SiteThemeToggle } from "@/components/SiteThemeToggle";
import Link from "next/link";

import { DishPhoto } from "@/components/site/DishPhoto";
import { BITES, SOUPS } from "@/components/site/visuals";
import "../(site)/site.css";

const FLOATING = [SOUPS[0], SOUPS[2], BITES[0], BITES[2]];

// Login and signup, in the same look as the public site.
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="site auth">
      <div className="orbit" aria-hidden="true">
        {FLOATING.map((d) => (
          <DishPhoto key={d.name} src={d.photo} size={132} />
        ))}
      </div>
      <SiteThemeToggle />
      <main className="auth-main">
        <Link href="/" className="logo" aria-label="fast_menu home">
          fast_menu
        </Link>
        <div className="auth-card">{children}</div>
      </main>
    </div>
  );
}
