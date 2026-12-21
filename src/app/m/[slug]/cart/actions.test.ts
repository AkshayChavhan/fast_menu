import { describe, it, expect, vi, beforeEach } from "vitest";

const state = vi.hoisted(() => ({
  rpcCalls: [] as { fn: string; args: Record<string, unknown> }[],
  placeResult: { data: { code: "ABC234", restaurant_id: "r1", table_label: null }, error: null } as {
    data: unknown;
    error: { code?: string; message: string } | null;
  },
}));

vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "1.2.3.4" }) }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/lib/push", () => ({ notifyRestaurant: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    rpc: async (fn: string, args: Record<string, unknown>) => {
      state.rpcCalls.push({ fn, args });
      if (fn === "check_rate_limit") return { data: true, error: null };
      return state.placeResult;
    },
  }),
}));

import { placeOrder } from "@/app/m/[slug]/cart/actions";

const base = {
  slug: "near-cafe",
  tableToken: null,
  serviceType: "dine_in" as const,
  note: "",
  lines: [
    {
      dish_id: "11111111-1111-1111-1111-111111111111",
      quantity: 1,
      note: null,
      variant_option_id: null,
      addon_option_ids: [],
    },
  ],
  deviceKey: "dev-1",
  locale: "en",
};

const placeCall = () => state.rpcCalls.find((c) => c.fn === "place_order");

beforeEach(() => {
  state.rpcCalls = [];
  state.placeResult = { data: { code: "ABC234", restaurant_id: "r1", table_label: null }, error: null };
});

describe("placeOrder() and GPS Guard", () => {
  it("passes the guest's position to the database", async () => {
    const res = await placeOrder({ ...base, location: { lat: 19.0002, lng: 73, accuracy: 6 } });
    expect(res).toEqual({ ok: true, code: "ABC234" });
    expect(placeCall()?.args).toMatchObject({ p_lat: 19.0002, p_lng: 73, p_accuracy_m: 6 });
  });

  it("sends no position arguments at all when there is none, so an older database still works", async () => {
    await placeOrder({ ...base, location: null });
    expect(placeCall()?.args).not.toHaveProperty("p_lat");
    await placeOrder(base);
    expect(state.rpcCalls.filter((c) => c.fn === "place_order").every((c) => !("p_lat" in c.args))).toBe(true);
  });

  it.each([
    { lat: 91, lng: 0, accuracy: 5 },
    { lat: 0, lng: 181, accuracy: 5 },
    { lat: Number.NaN, lng: 0, accuracy: 5 },
    { lat: 0, lng: 0, accuracy: -1 },
  ])("rejects an impossible position %j before calling the database", async (location) => {
    const res = await placeOrder({ ...base, location });
    expect(res.ok).toBe(false);
    expect(placeCall()).toBeUndefined();
  });

  it("shows the guest the database's too-far message", async () => {
    state.placeResult = {
      data: null,
      error: {
        code: "P0001",
        message: "You need to be at the restaurant to order: within 50 m, and you look to be about 100 m away.",
      },
    };
    const res = await placeOrder({ ...base, location: { lat: 19.0009, lng: 73, accuracy: 5 } });
    expect(res).toEqual({
      ok: false,
      error: "You need to be at the restaurant to order: within 50 m, and you look to be about 100 m away.",
    });
  });
});
