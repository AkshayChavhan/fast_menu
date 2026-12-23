import type { Metadata } from "next";

import { Banner, Closing, Section, Split, Steps, Ticks } from "@/components/site/blocks";
import { pageMetadata } from "@/lib/seo";
import { OrderCode } from "@/components/site/visuals";

export const metadata: Metadata = pageMetadata(
  "/table-ordering",
  "QR table ordering for restaurants | fast_menu",
  "Guests order from their phone, a waiter confirms, the kitchen cooks and the counter settles one bill per table. No app to install.",
);

export default function TableOrderingPage() {
  return (
    <>
      <Banner title="Ordering from the table" text="Guests choose, your waiter confirms, the kitchen cooks. On Pro and Enterprise." />
      <Section title="One order, start to finish" text="Nothing reaches the kitchen until a member of staff approves it.">
        <Steps
          items={[
            ["Guest orders", "They scan the table code and add dishes."],
            ["Guest shows the code", "The screen shows a short code and a QR."],
            ["Waiter confirms", "One scan sends it to the kitchen."],
            ["Counter settles", "One bill per table, marked paid once."],
          ]}
        />
      </Section>
      <Split
        title="A waiter stays in the loop"
        text="A mistaken tap costs nothing, and prices are checked again when the order is placed."
        visual={<OrderCode />}
      >
        <Ticks items={["Edit or add dishes after approval", "Move an order to another table", "Mark parcel or dine-in"]} />
      </Split>
      <Split
        flip
        title="GPS Guard"
        text="Guests can place dine-in orders only when their phone is inside your restaurant. You choose how far that reaches."
        visual={
          <div className="radar" aria-hidden="true">
            <i />
            <i />
            <i />
            <b>Your restaurant</b>
          </div>
        }
      >
        <Ticks items={["Stops orders from a photo of your table code", "Guests can still read the menu from anywhere", "Set it once in Settings"]} />
      </Split>
      <Closing title="Take the next order from the table" />
    </>
  );
}
