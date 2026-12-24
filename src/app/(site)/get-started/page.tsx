import type { Metadata } from "next";

import { Banner, Cards, Closing, Section, Steps } from "@/components/site/blocks";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata(
  "/get-started",
  "How to set up a QR menu for your restaurant | fast_menu",
  "Sign up, add or import your menu, publish it and print your QR codes. The steps and the questions owners ask before starting.",
);

export default function GetStartedPage() {
  return (
    <>
      <Banner title="Start your menu today" text="Build it first, pay when you publish." />
      <Section title="Three steps">
        <Steps
          items={[
            ["Sign up", "Your email becomes the owner login."],
            ["Add your menu", "Type it in or import it."],
            ["Choose a plan and publish", "Then print your QR codes."],
          ]}
        />
      </Section>
      <Section title="Questions owners ask">
        <Cards
          cols={2}
          items={[
            ["Do guests need an app?", "No. The menu opens in the phone's browser."],
            ["Can I change prices myself?", "Yes, from your phone or laptop. The next scan shows the new price."],
            ["Do I need a kitchen screen?", "No. Without it, approved orders go straight to the bill."],
            ["Can I start without ordering?", "Yes. A QR menu alone works on the Starter plan."],
          ]}
        />
      </Section>
      <Closing title="Put your menu on every table" />
    </>
  );
}
