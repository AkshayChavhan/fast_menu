// Subscription plans.
//
// starter (INR 2,000/yr) is the menu. pro (INR 5,000/yr) adds the things that
// run a floor — table ordering, the waiter app, the kitchen screen, the
// billing counter — plus staff logins, every language and schedules.
//
// This module decides what a plan allows. The database enforces the same rules
// for the parts that matter (see migrations/*_plans.sql): UI gating alone is
// bypassable with the anon key, so anything that creates an order is checked
// there too. Keep restaurant_plan() and effectivePlan() in step.

import { SUPPORTED_LOCALES } from "@/lib/constants";
import type { Restaurant } from "@/types/db";

export const PLANS = ["starter", "pro"] as const;
export type Plan = (typeof PLANS)[number];

export const PLAN_FEATURES = [
  // Table ordering end to end: guest cart, per-table QR, waiter app, kitchen
  // screen, billing counter, pause.
  "ordering",
  // Staff logins beyond the owner.
  "staff",
  // Menu schedules and date-ranged daily specials.
  "schedules",
  // More than STARTER_LOCALE_LIMIT languages on the menu.
  "languages",
  // Drop the fast_menu footer.
  "white_label",
] as const;
export type PlanFeature = (typeof PLAN_FEATURES)[number];

// starter grants none of the gated features; every gate is a pro gate. Kept as
// a map rather than a boolean so a middle tier can be added without touching
// the call sites.
const GRANTS: Record<Plan, ReadonlySet<PlanFeature>> = {
  starter: new Set<PlanFeature>(),
  pro: new Set<PlanFeature>(PLAN_FEATURES),
};

// Two is the floor that still demonstrates the feature: one language isn't
// "multi-language", and the switcher wouldn't even render.
export const STARTER_LOCALE_LIMIT = 2;

// Owner + 10. A mid-size restaurant runs 1-2 managers, a cashier, 3-5 waiters
// and 1-2 kitchen, so this never binds in practice — but it leaves room for a
// larger tier later. A cap can always be raised as a gift; lowering one costs
// customers.
export const PRO_STAFF_LIMIT = 10;

export function planAllows(plan: Plan, feature: PlanFeature): boolean {
  return GRANTS[plan].has(feature);
}

/** Active staff rows allowed, not counting the owner. */
export function staffLimit(plan: Plan): number {
  return planAllows(plan, "staff") ? PRO_STAFF_LIMIT : 0;
}

/** Languages the menu may be offered in. */
export function localeLimit(plan: Plan): number {
  return planAllows(plan, "languages")
    ? Number.POSITIVE_INFINITY
    : STARTER_LOCALE_LIMIT;
}

export function isPlan(value: string): value is Plan {
  return (PLANS as readonly string[]).includes(value);
}

// How long a menu stays readable after the last entitlement ends. QR codes are
// printed and glued to tables, so a failed card must not be a dinner-service
// outage — ordering stops at once, the menu does not. Mirrors plan_grace().
export const PLAN_GRACE_DAYS = 30;
const GRACE_MS = PLAN_GRACE_DAYS * 24 * 60 * 60 * 1000;

function paidTermEnd(r: { plan_expires_at: string | null }): number | null {
  if (!r.plan_expires_at) return null;
  const t = Date.parse(r.plan_expires_at);
  return Number.isFinite(t) ? t : null;
}

type PlanSource = Pick<
  Restaurant,
  "plan" | "plan_expires_at" | "trial_status" | "trial_ends_at"
>;

// May this restaurant put its menu up? Mirrors enforce_trial_before_publish():
// a paid term, or a free trial that was already running when trials ended.
export function canPublish(
  r: Pick<Restaurant, "plan_expires_at" | "trial_status">,
  now: Date = new Date(),
): boolean {
  const paid = paidTermEnd(r);
  return r.trial_status === "active" || (paid !== null && paid > now.getTime());
}

// What the restaurant is on right now. Never read `restaurant.plan` directly:
// a paid plan past its expiry is a starter, and a restaurant still inside its
// trial is a pro whatever the column says.
export function effectivePlan(r: PlanSource, now: Date = new Date()): Plan {
  const t = now.getTime();

  // A null expiry means no paid subscription, not "forever": comping an
  // account is done by setting the date far out, the same idiom the baseline
  // documents for trial_ends_at.
  const paidUntil = paidTermEnd(r);
  if (r.plan === "pro" && paidUntil !== null && paidUntil > t) return "pro";

  // The trial runs as pro so an owner feels the ordering system before paying.
  // needs_review is included because publishing is blocked separately and a
  // hotel under review is meant to keep building.
  const trialEnds = Date.parse(r.trial_ends_at);
  if (
    (r.trial_status === "active" || r.trial_status === "needs_review") &&
    Number.isFinite(trialEnds) &&
    trialEnds > t
  ) {
    return "pro";
  }

  return "starter";
}

export const PLAN_LABELS: Record<Plan, string> = {
  starter: "Starter",
  pro: "Pro",
};

// What an owner is told a plan costs and includes — on the public pricing
// section and on the upgrade page. One list, so the two cannot disagree.
//
// The amount actually charged is PLAN_PRICE_PAISE in lib/payments/razorpay.ts;
// plans.test.ts holds these labels to it.
export const PLAN_PRICE_LABELS: Record<Plan, string> = {
  starter: "₹2,000",
  pro: "₹5,000",
};

/** Every plan is sold by the year. */
export const PLAN_TERM_LABEL = "year";

// The published terms. NOT yet enforced: the app has no dish limit and still
// allows PRO_STAFF_LIMIT staff logins on Pro. See docs/PLANS.md.
export const DISH_LIMITS = { starter: 60, pro: 200, enterprise: 500 } as const;
export const INCLUDED_STAFF_LOGINS = { pro: 5, enterprise: 15 } as const;
export const EXTRA_LOGIN_LABEL = "₹120 a month";

// Named on both Pro and Enterprise.
const GPS_GUARD = "GPS Guard: dine-in orders only from inside your restaurant";

export const PLAN_TAGLINES: Record<Plan, string> = {
  starter: "For small cafés and bars.",
  pro: "For restaurants taking table orders.",
};

// Pro's list is what it adds: it is always shown under "Everything in Starter".
export const PLAN_INCLUDES: Record<Plan, readonly string[]> = {
  starter: [
    `Up to ${DISH_LIMITS.starter} dishes`,
    "QR menu with photos, allergens and diet tags",
    "Sizes, add-ons, pairings and a sold-out switch",
    "Two languages",
    "Guest reviews and your Google review link",
    "Import and export of your menu",
  ],
  pro: [
    `Up to ${DISH_LIMITS.pro} dishes`,
    `${INCLUDED_STAFF_LOGINS.pro} staff logins, plus the owner`,
    "Table ordering, with a QR code for each table",
    "Call waiter and request bill",
    GPS_GUARD,
    "Waiter app, kitchen screen and billing counter",
    "Sales reports",
    `${SUPPORTED_LOCALES.length} languages`,
    "Breakfast, lunch and dinner menus, and daily specials",
    "No fast_menu branding",
  ],
};

// Announced, not sold: deliberately not in PLANS, so it cannot be bought or
// granted until the app can deliver it.
export const ENTERPRISE = {
  label: "Enterprise",
  priceLabel: "₹9,999",
  tagline: "For large restaurants.",
  includes: [
    `Up to ${DISH_LIMITS.enterprise} dishes`,
    `${INCLUDED_STAFF_LOGINS.enterprise} staff logins, plus the owner`,
    GPS_GUARD,
  ],
} as const;

export const PRICING_EXTRAS: readonly { title: string; detail: string }[] = [
  {
    title: "Extra staff login",
    detail: `${EXTRA_LOGIN_LABEL} each, billed yearly (₹1,440). Pro and Enterprise only.`,
  },
  {
    title: "Grow add-on (coming soon)",
    detail: "₹2,999 a year on Pro or Enterprise: thank-you messages, reminders and offers.",
  },
  {
    title: "One-time setup",
    detail:
      "Starter ₹999, Pro ₹2,999, Enterprise quoted separately. Free for our first five restaurants.",
  },
  {
    title: "Charged separately",
    detail: "Message charges and payment gateway fees.",
  },
];

export const PRICING_TERMS: readonly string[] = [
  "Plans are billed yearly.",
  "Need 4 or more extra logins on Pro? Enterprise will cost you less.",
  `More than ${DISH_LIMITS.enterprise} dishes? Ask us for a quote.`,
];

export const COMING_SOON: readonly string[] = [
  "GST on bills",
  "UPI payment from the menu",
  "Grow add-on",
];

// Shown when a gate is hit. Phrased as what they'd gain, not what they lack.
export const UPGRADE_PROMPTS: Record<PlanFeature, string> = {
  ordering: "Take orders at the table with the Pro plan.",
  staff: "Add waiters, cashiers and kitchen logins with the Pro plan.",
  schedules: "Run breakfast, lunch and dinner menus with the Pro plan.",
  languages: `Offer more than ${STARTER_LOCALE_LIMIT} languages with the Pro plan.`,
  white_label: "Remove fast_menu branding with the Pro plan.",
};

type LiveSource = PlanSource & Pick<Restaurant, "is_published">;

// Is the public menu up? Mirrors restaurant_is_live(). Three states in all:
// entitled (full plan), grace (menu up, plan already dropped to starter so
// ordering is off), and dark.
export function isLive(r: LiveSource, now: Date = new Date()): boolean {
  if (!r.is_published) return false;

  const trialEnds = Date.parse(r.trial_ends_at);
  const ends = Math.max(
    paidTermEnd(r) ?? Number.NEGATIVE_INFINITY,
    Number.isFinite(trialEnds) ? trialEnds : Number.NEGATIVE_INFINITY,
  );
  if (!Number.isFinite(ends)) return false;

  return now.getTime() < ends + GRACE_MS;
}

/** In the window where the menu is up but the subscription has lapsed. */
export function isInGrace(r: LiveSource, now: Date = new Date()): boolean {
  return isLive(r, now) && effectivePlan(r, now) === "starter" && !isPaidNow(r, now);
}

function isPaidNow(r: PlanSource, now: Date): boolean {
  const paid = paidTermEnd(r);
  return paid !== null && paid > now.getTime();
}

/** When the public menu goes dark, or null if nothing has lapsed. */
export function graceEndsAt(r: LiveSource, now: Date = new Date()): Date | null {
  if (!isInGrace(r, now)) return null;

  const trialEnds = Date.parse(r.trial_ends_at);
  const ends = Math.max(
    paidTermEnd(r) ?? Number.NEGATIVE_INFINITY,
    Number.isFinite(trialEnds) ? trialEnds : Number.NEGATIVE_INFINITY,
  );
  return Number.isFinite(ends) ? new Date(ends + GRACE_MS) : null;
}

