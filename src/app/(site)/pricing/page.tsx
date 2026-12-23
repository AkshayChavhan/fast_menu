import type { Metadata } from "next";

import { Banner, Closing, Section } from "@/components/site/blocks";
import { pageMetadata } from "@/lib/seo";
import { Plans, PricingDetails } from "@/components/site/Pricing";

export const metadata: Metadata = pageMetadata(
  "/pricing",
  "QR menu pricing: yearly plans for restaurants | fast_menu",
  "Yearly plans for QR menus and table ordering. Compare what Starter, Pro and Enterprise include for your restaurant, café, bar or hotel.",
);

export default function PricingPage() {
  return (
    <>
      <Banner title="One price for the year" text="Three plans. Pick the one that fits your room." />
      <Section>
        <Plans />
        <PricingDetails />
      </Section>
      <Closing title="Put your menu on every table" />
    </>
  );
}
