import type { Metadata } from "next";

import { Banner, Cards, Closing, Section, Split, Ticks } from "@/components/site/blocks";
import { pageMetadata } from "@/lib/seo";
import { TablesPhone, Ticket } from "@/components/site/visuals";

export const metadata: Metadata = pageMetadata(
  "/waiter-and-kitchen",
  "Waiter app and kitchen screen for restaurants | fast_menu",
  "Waiters scan and approve orders on their phone, the kitchen tracks each dish on a tablet, and everyone sees the same tables.",
);

export default function WaiterAndKitchenPage() {
  return (
    <>
      <Banner title="One floor, one picture" text="Waiters, kitchen and counter see the same tables. On Pro and Enterprise." />
      <Split title="Waiter app" text="Runs on the phones your staff already carry." visual={<TablesPhone />}>
        <Ticks items={["Scan and approve guest orders", "Take an order yourself", "See the table board", "Get told when food is ready"]} />
      </Split>
      <Split
        flip
        title="Kitchen screen"
        text="A tablet on the pass, dark and easy to read."
        visual={
          <div className="tickets">
            <Ticket title="Table 4 · Queued" lines={["2 × Manchow Soup", "1 × Jalapeño Cheese Poppers"]} note="Note: less spicy" />
            <Ticket title="Table 2 · Cooking" lines={["1 × Burnt Coriander Chicken", "1 × Masala Papad"]} />
            <Ticket title="Table 7 · Ready" lines={["1 × Tom Kha", "1 × French Fries"]} />
          </div>
        }
      >
        <Ticks items={["Tickets arrive the moment a waiter approves", "Queued, cooking, ready", "A time for each dish"]} />
      </Split>
      <Section title="A login for every role" text="You create them. Nobody needs to register.">
        <Cards
          cols={4}
          items={[
            ["Manager", "Menu, staff, billing and the floor. Not settings."],
            ["Cashier", "Billing counter and reports only."],
            ["Waiter", "The waiter app: scan, approve, take and edit orders."],
            ["Kitchen", "The kitchen ticket screen."],
          ]}
        />
      </Section>
      <Closing title="Give every shift the same picture" />
    </>
  );
}
