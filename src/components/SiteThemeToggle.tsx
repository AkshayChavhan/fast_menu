"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

import { applySiteTheme, currentSiteTheme, subscribeTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const serverTheme = (): Theme => "dark";

// Light / dark for every screen but the guest menu, which has its own button.
export function SiteThemeToggle({ className }: { className?: string }) {
  const theme = useSyncExternalStore(subscribeTheme, currentSiteTheme, serverTheme);
  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "light" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={() => applySiteTheme(next)}
      aria-label={label}
      title={label}
      className={cn(
        "theme-button inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 ring-neutral-400/50 transition hover:text-brand-500",
        className,
      )}
    >
      {next === "light" ? (
        <Sun className="h-5 w-5" aria-hidden />
      ) : (
        <Moon className="h-5 w-5" aria-hidden />
      )}
    </button>
  );
}
