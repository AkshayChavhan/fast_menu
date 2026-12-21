import { describe, it, expect, vi, beforeEach } from "vitest";

const state = vi.hoisted(() => ({
  guardError: null as string | null,
  plan: "pro" as "pro" | "starter",
  updated: [] as Record<string, unknown>[],
  updateError: null as { message: string } | null,
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/menu-cache", () => ({ invalidateRestaurants: vi.fn() }));
vi.mock("../lib", () => ({
  requireRestaurantAccess: async () => {
    if (state.guardError) return { ok: false, error: state.guardError };
    return {
      ok: true,
      userId: "actor-1",
      role: "owner",
      supabase: {
        from: () => ({
          update: (patch: Record<string, unknown>) => {
            state.updated.push(patch);
            return { eq: async () => ({ error: state.updateError }) };
          },
        }),
      },
    };
  },
  getPlan: async () => state.plan,
}));

import { updateGpsGuard } from "@/app/dashboard/settings/actions";

const RID = "11111111-1111-1111-1111-111111111111";

function form(fields: Record<string, string>) {
  const fd = new FormData();
  fd.set("restaurantId", RID);
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

const valid = { gps_guard_enabled: "true", gps_radius_m: "50", latitude: "19.07609", longitude: "72.877426" };

beforeEach(() => {
  state.guardError = null;
  state.plan = "pro";
  state.updated = [];
  state.updateError = null;
});

describe("updateGpsGuard()", () => {
  it("saves the switch, the radius and the location", async () => {
    const res = await updateGpsGuard(null, form(valid));
    expect(res).toEqual({ ok: true });
    expect(state.updated).toEqual([
      { gps_guard_enabled: true, gps_radius_m: 50, latitude: 19.07609, longitude: 72.877426 },
    ]);
  });

  it.each(["10", "25", "100", "200", "500"])("accepts the %s m choice", async (radius) => {
    const res = await updateGpsGuard(null, form({ ...valid, gps_radius_m: radius }));
    expect(res).toEqual({ ok: true });
    expect(state.updated[0].gps_radius_m).toBe(Number(radius));
  });

  it.each([
    ["4", /can't be less than 5 m/],
    ["2001", /can't be more than 2000 m/],
    ["10.5", /whole number/],
    ["", /distance in metres/],
    ["abc", /distance in metres/],
  ])("refuses a radius of %j", async (radius, message) => {
    const res = await updateGpsGuard(null, form({ ...valid, gps_radius_m: radius }));
    expect(res.ok).toBe(false);
    expect(!res.ok && res.error).toMatch(message);
    expect(state.updated).toEqual([]);
  });

  it("will not switch the guard on without a location", async () => {
    const res = await updateGpsGuard(null, form({ ...valid, latitude: "", longitude: "" }));
    expect(res.ok).toBe(false);
    expect(!res.ok && res.error).toMatch(/Set the restaurant's location first/);
    expect(state.updated).toEqual([]);
  });

  it("lets the location be cleared while the guard is off", async () => {
    const res = await updateGpsGuard(
      null,
      form({ ...valid, gps_guard_enabled: "false", latitude: "", longitude: "" }),
    );
    expect(res).toEqual({ ok: true });
    expect(state.updated[0]).toMatchObject({ gps_guard_enabled: false, latitude: null, longitude: null });
  });

  it.each([
    [{ latitude: "91", longitude: "72" }, /Latitude must be/],
    [{ latitude: "19", longitude: "181" }, /Longitude must be/],
    [{ latitude: "19", longitude: "" }, /Longitude must be/],
    [{ latitude: "north", longitude: "72" }, /Latitude must be/],
  ])("refuses the coordinates %j", async (coords, message) => {
    const res = await updateGpsGuard(null, form({ ...valid, ...coords }));
    expect(res.ok).toBe(false);
    expect(!res.ok && res.error).toMatch(message);
    expect(state.updated).toEqual([]);
  });

  it("keeps the guard a Pro feature, like ordering itself", async () => {
    state.plan = "starter";
    const on = await updateGpsGuard(null, form(valid));
    expect(on.ok).toBe(false);
    expect(state.updated).toEqual([]);

    const off = await updateGpsGuard(null, form({ ...valid, gps_guard_enabled: "false" }));
    expect(off).toEqual({ ok: true });
  });

  it("refuses when the actor may not manage settings", async () => {
    state.guardError = "You don't have permission to do that";
    const res = await updateGpsGuard(null, form(valid));
    expect(res).toEqual({ ok: false, error: "You don't have permission to do that" });
    expect(state.updated).toEqual([]);
  });

  it("reports a database refusal", async () => {
    state.updateError = { message: "violates check constraint" };
    const res = await updateGpsGuard(null, form(valid));
    expect(res).toEqual({ ok: false, error: "violates check constraint" });
  });
});
