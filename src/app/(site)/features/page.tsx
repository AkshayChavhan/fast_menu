import type { Metadata } from "next";

import { Banner, Cards, Closing, Section } from "@/components/site/blocks";
import { pageMetadata } from "@/lib/seo";
import { LiveDemo } from "@/components/site/LiveDemo";
import { SUPPORTED_LOCALES } from "@/lib/constants";

export const metadata: Metadata = pageMetadata(
  "/features",
  "QR menu features: photos, allergens, languages | fast_menu",
  "Photos, sizes and add-ons, allergen and diet tags, a sold-out switch, timed menus and many languages, all on one QR menu you edit from your phone.",
);

export default function FeaturesPage() {
  return (
    <>
      <Banner title="Everything on one menu" text="One place for your dishes, your tables and your team." />
      <Section title="Try it yourself" text="Change a price on your phone. Your guest sees it on the next scan.">
        <LiveDemo />
      </Section>
      <Section title="The menu" text="Everything a guest reads before ordering.">
        <Cards
          items={[
            ["Photos and descriptions", "Show the dish, not just its name."],
            ["Sizes, add-ons, pairings", "Charge for extra chicken without printing a second menu."],
            ["Allergens and diet tags", "Vegetarian and other filters, on the guest's phone."],
            ["Sold-out switch", "Turn a dish off when the kitchen runs out."],
            ["Schedules and specials", "Breakfast, lunch and happy hour menus that switch on time. On Pro."],
            [`${SUPPORTED_LOCALES.length} languages`, "Including Hindi, Marathi, Tamil, Bengali, Arabic and Japanese. Starter has two."],
          ]}
        />
      </Section>
      <Section title="The floor" text="On the Pro plan.">
        <Cards
          items={[
            ["Table ordering", "A QR code for each table."],
            ["Call waiter, request bill", "One tap, no waving."],
            ["GPS Guard", "Dine-in orders only from inside your restaurant."],
            ["Waiter app", "Approve, edit and move orders."],
            ["Kitchen screen", "Live tickets with a time for each dish."],
            ["Billing counter", "Open bills, paid bills and today's takings."],
          ]}
        />
      </Section>
      <Section title="The business">
        <Cards
          items={[
            ["Sales reports", "Sales, orders and average bill, day by day. On Pro."],
            ["Guest reviews", "Collect feedback and point guests to Google."],
            ["Import and export", "Move your menu in or out as a file."],
          ]}
        />
      </Section>
      <Closing title="Put your menu on every table" />
    </>
  );
}
