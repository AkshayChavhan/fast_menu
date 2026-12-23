import type { Metadata } from "next";

import { JsonLd } from "@/components/JsonLd";
import { DishPhoto } from "@/components/site/DishPhoto";
import { Actions, Cards, Closing, Section, Split, Steps } from "@/components/site/blocks";
import { Plans, PricingDetails } from "@/components/site/Pricing";
import { BITES, PhoneMenu, SOUPS } from "@/components/site/visuals";
import { SUPPORTED_LOCALES } from "@/lib/constants";
import { PLANS, PLAN_LABELS, PLAN_PRICE_LABELS } from "@/lib/plans";
import { OG_IMAGE, SITE_NAME, SITE_URL, pageMetadata } from "@/lib/seo";

// The figures and prices below come from the same constants the app uses.
const LANGUAGE_COUNT = SUPPORTED_LOCALES.length;

const FLOATING = [SOUPS[1], BITES[0], BITES[2], BITES[3]];

export const metadata: Metadata = pageMetadata(
  "/",
  "QR menu and table ordering for restaurants | fast_menu",
  "QR code menus and table ordering for restaurants, cafés, bars and hotels. Change prices from your phone, mark dishes sold out and never reprint.",
);

// Only the plans on sale today; prices come from the same list the page shows.
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE_NAME,
  url: SITE_URL,
  image: `${SITE_URL}${OG_IMAGE.url}`,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description: metadata.description,
  offers: PLANS.map((plan) => ({
    "@type": "Offer",
    name: PLAN_LABELS[plan],
    price: PLAN_PRICE_LABELS[plan].replace(/\D/g, ""),
    priceCurrency: "INR",
  })),
  publisher: { "@type": "Organization", name: "Make Me Online", url: "https://makemeonline.in" },
};

export default function LandingPage() {
  return (
    <>
      <JsonLd data={STRUCTURED_DATA} />
      <section className="hero">
        <div className="hero-copy">
          <h1>
            Dinner, defying gravity
          </h1>
          <p>QR menus and table ordering for restaurants, cafés, bars and hotels.</p>
          <Actions pricing="#pricing" />
        </div>
        <div className="stage">
          <PhoneMenu title="Cave Hearth Soups" dishes={SOUPS} />
          <div className="floating" aria-hidden="true">
            {FLOATING.map((d) => (
              <div key={d.name} className="float">
                <DishPhoto src={d.photo} size={96} />
                <b>{d.name}</b>
                <span>₹{d.price}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Section title="From your kitchen to their table" text="Three steps, and no app for your guests to install.">
        <Steps
          items={[
            ["Build your menu", "Add categories, dishes, photos, prices and add-ons. Or import the list you already have."],
            ["Print the QR code", "One code for the whole room, or one for each table."],
            ["Run the floor", "Guests browse and order. A waiter confirms. The kitchen cooks. The counter marks it paid."],
          ]}
        />
      </Section>

      <Split
        title="Your menu, on their phone"
        text={`Photos, diet tags, allergens and ${LANGUAGE_COUNT} languages. Mark a dish sold out and it shows at once.`}
        visual={<PhoneMenu title="Starters" dishes={BITES} />}
      />

      <Section title="Built for the whole team">
        <Cards
          items={[
            ["Waiter", "Scans, approves and takes orders from a phone."],
            ["Kitchen", "Sees tickets and moves each dish from queued to cooking to ready."],
            ["Counter", "Sees every open bill and marks it paid once."],
          ]}
        />
      </Section>

      <Section id="pricing" title="Simple yearly pricing">
        <Plans />
        <PricingDetails />
      </Section>

      <Closing title="Put your menu on every table" pricing="#pricing" />
    </>
  );
}
