import type { Metadata } from "next";

import { Banner, Closing, Section } from "@/components/site/blocks";
import { Plans, PricingDetails } from "@/components/site/Pricing";

export const metadata: Metadata = { title: "Pricing — fast_menu" };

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
