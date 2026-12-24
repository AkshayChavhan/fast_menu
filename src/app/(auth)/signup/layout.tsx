import type { Metadata } from "next";

// The page is a client component, so its tags live here.
export const metadata: Metadata = {
  title: "Create your account | fast_menu",
  description: "Create a fast_menu account for your restaurant.",
  robots: { index: false, follow: true },
};

export default function SignupLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
