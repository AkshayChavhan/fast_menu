import type { Metadata } from "next";

import { DishPhoto } from "@/components/site/DishPhoto";
import { Banner, Closing, Section, Split, Ticks } from "@/components/site/blocks";
import { pageMetadata } from "@/lib/seo";
import { BITES, PhoneMenu, SOUPS } from "@/components/site/visuals";

export const metadata: Metadata = pageMetadata(
  "/guest-menu",
  "The guest menu: scan and browse, no app | fast_menu",
  "What your guest sees after scanning: search, a vegetarian filter, categories and dish photos, opened straight in the phone browser.",
);

export default function GuestMenuPage() {
  return (
    <>
      <Banner title="Scan. Browse. Order." text="Your whole menu in the guest's hand, with no app." />
      <Split
        title="What your guest sees"
        text="They scan, and the menu opens in the browser. No download and no sign up."
        visual={<PhoneMenu title="Starters" dishes={BITES} />}
      >
        <Ticks
          items={[
            "Search any dish",
            "Filter to vegetarian",
            "Jump between categories",
            "Add a note for the kitchen, with table ordering",
            "Order more at any time, with table ordering",
          ]}
        />
      </Split>
      <Section title="A menu that reads like your restaurant" text="Sample dishes, with the descriptions a guest reads.">
        <div className="grid cols-2">
          {[...SOUPS, ...BITES].map((d) => (
            <div key={d.name} className="card dish">
              <DishPhoto src={d.photo} size={132} alt={d.name} className="dish-photo" />
              <div>
                <h3>
                  {d.name} <span>₹{d.price}</span>
                </h3>
                <p>{d.text}</p>
                {d.veg && <em>Vegetarian</em>}
              </div>
            </div>
          ))}
        </div>
      </Section>
      <Closing title="Show your guests the food" />
    </>
  );
}
