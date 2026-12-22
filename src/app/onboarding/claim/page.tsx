import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";

import { Wordmark } from "@/components/Wordmark";
import { accountLocked, requireContext } from "@/lib/membership";
import { homeFor } from "@/lib/permissions";

export const metadata: Metadata = {
  title: "Account locked — fast_menu",
};

// There is no free trial to claim any more. This address remains for the one
// case that still needs it: an account refused earlier as a duplicate.
export default async function LockedAccountPage() {
  const { restaurant, role } = await requireContext(undefined, {
    allowLocked: true,
  });

  if (role !== "owner") redirect(homeFor(role));
  if (!accountLocked(restaurant.trial_status)) redirect("/dashboard");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Wordmark />
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <ShieldAlert className="mx-auto h-8 w-8 text-red-600" aria-hidden />
          <h1 className="mt-4 text-xl font-bold tracking-tight text-neutral-900">
            This hotel already has an account
          </h1>
          <p className="mt-3 text-sm text-neutral-600">
            If you work at that hotel, ask its owner to add you as a manager or
            staff member. If you think this is a mistake, contact support.
          </p>
        </div>

        <form action="/auth/signout" method="post" className="mt-6 text-center">
          <button
            type="submit"
            className="text-xs font-medium text-neutral-500 underline-offset-2 hover:underline"
          >
            Sign out
          </button>
        </form>
      </div>
    </main>
  );
}
