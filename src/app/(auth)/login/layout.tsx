import type { Metadata } from "next";

// The page is a client component, so its tags live here.
export const metadata: Metadata = {
  title: "Login | fast_menu",
  description: "Sign in to your fast_menu account.",
  robots: { index: false, follow: true },
};

export default function LoginLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
