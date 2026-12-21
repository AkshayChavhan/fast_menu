// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { Ticket } from "@/app/kitchen/data";
import type { OrderItem } from "@/types/db";

const actions = vi.hoisted(() => ({
  setItemStatus: vi.fn(async () => ({ ok: true as const })),
  setOrderStatus: vi.fn(async () => ({ ok: true as const })),
  setItemPrepTime: vi.fn(async () => ({ ok: true as const })),
}));

vi.mock("@/app/kitchen/actions", () => actions);
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/realtime", () => ({ useRealtimeRefresh: vi.fn() }));

import { KitchenBoard } from "@/components/kitchen/KitchenBoard";

const NOW = new Date("2026-12-21T16:00:00Z").getTime();
const IN = (mins: number) => new Date(NOW + mins * 60000).toISOString();

function item(over: Partial<OrderItem>): OrderItem {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    order_id: "o1",
    restaurant_id: "r1",
    dish_id: null,
    name: "Tomato Soup",
    unit_price_cents: 18000,
    quantity: 1,
    line_total_cents: 18000,
    variant: null,
    addons: [],
    note: null,
    kds_status: "queued",
    prep_minutes: null,
    eta_at: null,
    sort_order: 0,
    created_at: "",
    ...over,
  };
}

function ticket(items: OrderItem[]): Ticket {
  return {
    id: "o1",
    code: "B5QM5N",
    where: "5",
    ready: false,
    items,
    approved_at: IN(-3),
    note: null,
    source: "waiter",
    last_edited_at: null,
  } as unknown as Ticket;
}

function renderBoard(items: OrderItem[]) {
  return render(<KitchenBoard restaurantId="r1" tickets={[ticket(items)]} timezone="Asia/Kolkata" />);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"], now: NOW });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("KitchenBoard prep time", () => {
  it("offers Add time on a queued line and sets a preset", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderBoard([item({})]);

    await user.click(screen.getByRole("button", { name: "Add a time for Tomato Soup" }));
    await user.click(screen.getByRole("button", { name: "15" }));

    expect(actions.setItemPrepTime).toHaveBeenCalledWith({
      itemId: "00000000-0000-0000-0000-000000000001",
      minutes: 15,
      code: "B5QM5N",
    });
    // Choosing a time does not also move the line on.
    expect(actions.setItemStatus).not.toHaveBeenCalled();
  });

  it("takes any number of minutes, and refuses one that is out of range", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderBoard([item({})]);
    await user.click(screen.getByRole("button", { name: "Add a time for Tomato Soup" }));

    const box = screen.getByLabelText("Other number of minutes");
    const set = screen.getByRole("button", { name: "Set" });
    await user.type(box, "999");
    expect((set as HTMLButtonElement).disabled).toBe(true);

    await user.clear(box);
    await user.type(box, "7");
    expect((set as HTMLButtonElement).disabled).toBe(false);
    await user.click(set);
    expect(actions.setItemPrepTime).toHaveBeenCalledWith(expect.objectContaining({ minutes: 7 }));
  });

  it("shows the time left on the line and when the ticket will be ready", async () => {
    renderBoard([item({ prep_minutes: 12, eta_at: IN(8), kds_status: "preparing" })]);
    expect(screen.getByRole("button", { name: /Time for Tomato Soup: 12 min · 8 left/ })).toBeTruthy();
    expect(screen.getByText(/Ready by/).textContent).toMatch(/· 8 min/);
  });

  it("marks a late line", async () => {
    renderBoard([item({ prep_minutes: 10, eta_at: IN(-4), kds_status: "preparing" })]);
    expect(screen.getByRole("button", { name: /10 min · 4 over/ })).toBeTruthy();
    expect(screen.getByText(/Ready by/).textContent).toMatch(/late/);
  });

  it("lets the chef clear a time", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderBoard([item({ prep_minutes: 12, eta_at: IN(8) })]);
    await user.click(screen.getByRole("button", { name: /Time for Tomato Soup/ }));
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(actions.setItemPrepTime).toHaveBeenCalledWith(expect.objectContaining({ minutes: null }));
  });

  it("offers no time on a line that is already ready or served", () => {
    renderBoard([
      item({ id: "00000000-0000-0000-0000-000000000002", name: "Dosa", kds_status: "ready" }),
      item({ id: "00000000-0000-0000-0000-000000000003", name: "Chai", kds_status: "served" }),
    ]);
    expect(screen.queryByRole("button", { name: /Add a time/ })).toBeNull();
  });

  it("counts down as the clock moves", async () => {
    renderBoard([item({ prep_minutes: 12, eta_at: IN(8), kds_status: "preparing" })]);
    expect(screen.getByRole("button", { name: /8 left/ })).toBeTruthy();
    await vi.advanceTimersByTimeAsync(3 * 60000);
    expect(screen.getByRole("button", { name: /5 left/ })).toBeTruthy();
    const ticketEl = document.querySelector("[data-ticket]") as HTMLElement;
    expect(within(ticketEl).getByText(/Ready by/)).toBeTruthy();
  });
});
