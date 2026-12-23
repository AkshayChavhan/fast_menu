import { SiteThemeToggle } from "@/components/SiteThemeToggle";

// The onboarding pages in the site's colours (app/globals.css).
export default function OnboardingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="app">
      {children}
      <SiteThemeToggle className="fixed bottom-4 right-4 z-40 bg-white text-neutral-800 shadow-lg dark:bg-neutral-900 dark:text-neutral-100" />
    </div>
  );
}
