import { SiteThemeToggle } from "@/components/SiteThemeToggle";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Clock, LogOut } from "lucide-react";
import { getActiveContext } from "./lib";
import { homeFor, ROLE_LABELS } from "@/lib/permissions";
import { canPublish, effectivePlan, graceEndsAt, PLAN_LABELS } from "@/lib/plans";
import { SidebarNav } from "@/components/dashboard/SidebarNav";
import { MobileNav } from "@/components/dashboard/MobileNav";
import { getAdminRole } from "@/app/admin/lib";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { restaurant, email, role } = await getActiveContext();

  // The few operators also get a link into /admin. Everyone else never
  // learns the pages exist.
  const adminRole = await getAdminRole();

  // Waiters and kitchen staff have their own apps; the dashboard is the back
  // office. Navigation never links here for them, so this only catches a
  // typed URL.
  const plan = effectivePlan(restaurant);
  // Lapsed, but the menu is still up. Says when that ends.
  const graceUntil = graceEndsAt(restaurant);

  const home = homeFor(role);
  if (home !== "/dashboard") redirect(home);

  return (
    <div className="app min-h-screen bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      {/* Topbar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-neutral-200 bg-white/90 px-4 backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/90">
        <MobileNav restaurantName={restaurant.name} role={role} plan={plan} adminRole={adminRole} />
        <div className="flex min-w-0 items-center gap-2">
          <span className="hidden text-lg font-bold text-brand-600 lg:inline">
            fast_menu
          </span>
          <span className="hidden text-neutral-300 lg:inline">/</span>
          <span className="truncate text-sm font-semibold" title={restaurant.name}>
            {restaurant.name}
          </span>
          <span
            className={
              "ml-1 hidden shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium sm:inline " +
              (restaurant.is_published
                ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                : "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400")
            }
          >
            {restaurant.is_published ? "Published" : "Draft"}
          </span>
          <span className="ml-1 hidden shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-brand-950/50 dark:text-brand-300 sm:inline">
            {PLAN_LABELS[plan]}
          </span>
        </div>

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden max-w-[220px] truncate text-xs text-neutral-500 sm:inline">
            {email ? `${email} · ` : null}
            {ROLE_LABELS[role]}
          </span>
          <SiteThemeToggle />
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </form>
        </div>
      </header>

      {graceUntil ? (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
          Your subscription has ended. Your menu stays live until{" "}
          {graceUntil.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
          , but Pro features are switched off.{" "}
          <Link href="/dashboard/upgrade" className="underline">
            Renew
          </Link>
        </div>
      ) : null}

      {!graceUntil && !restaurant.is_published && !canPublish(restaurant) ? (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          Build your menu now. To publish it,{" "}
          <Link href="/dashboard/upgrade" className="underline">
            choose a plan
          </Link>
          .
        </div>
      ) : null}

      {restaurant.trial_status === "needs_review" ? (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <Clock className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
          We&apos;re checking your hotel. Keep building; publishing switches on once the
          check is done.
        </div>
      ) : null}

      <div className="mx-auto flex w-full max-w-7xl">
        {/* Static sidebar (desktop) */}
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 overflow-y-auto border-r border-neutral-200 p-4 lg:block dark:border-neutral-800">
          <p className="mb-3 px-3 text-xs font-medium uppercase tracking-wide text-neutral-400">
            Manage
          </p>
          <SidebarNav role={role} plan={plan} adminRole={adminRole} />
        </aside>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
