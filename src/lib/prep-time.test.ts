import { describe, expect, it } from "vitest";

import {
  PREP_PRESETS_MIN,
  isValidPrepMinutes,
  minutesLeft,
  prepStatus,
  ticketEta,
} from "@/lib/prep-time";

const NOW = Date.parse("2026-12-21T16:00:00Z");
const at = (mins: number, extraSec = 0) => new Date(NOW + mins * 60000 + extraSec * 1000).toISOString();

describe("minutesLeft()", () => {
  it("counts whole minutes, rounding up so '1 left' lasts until due", () => {
    expect(minutesLeft(at(8), NOW)).toBe(8);
    expect(minutesLeft(at(8, -1), NOW)).toBe(8);
    expect(minutesLeft(at(0, 1), NOW)).toBe(1);
    expect(minutesLeft(at(0), NOW)).toBe(0);
  });

  it("goes negative once the dish is late", () => {
    expect(minutesLeft(at(-3), NOW)).toBe(-3);
    expect(minutesLeft(at(0, -30), NOW)).toBe(0);
  });
});

describe("prepStatus()", () => {
  it("shows the chef's time and what is left", () => {
    expect(prepStatus(12, at(8), NOW)).toEqual({ label: "12 min · 8 left", late: false });
  });

  it("says due now, then how far over", () => {
    expect(prepStatus(12, at(0), NOW)).toEqual({ label: "12 min · due now", late: true });
    expect(prepStatus(12, at(-4), NOW)).toEqual({ label: "12 min · 4 over", late: true });
  });

  it("shows only the set time before the browser has a clock", () => {
    expect(prepStatus(12, at(8), null)).toEqual({ label: "12 min", late: false });
  });
});

describe("ticketEta()", () => {
  it("is the latest time among lines still being made", () => {
    expect(
      ticketEta([
        { kds_status: "preparing", eta_at: at(5) },
        { kds_status: "queued", eta_at: at(20) },
        { kds_status: "queued", eta_at: null },
      ]),
    ).toBe(at(20));
  });

  it("ignores lines that are already ready or served", () => {
    expect(
      ticketEta([
        { kds_status: "ready", eta_at: at(30) },
        { kds_status: "served", eta_at: at(40) },
        { kds_status: null, eta_at: at(6) },
      ]),
    ).toBe(at(6));
  });

  it("is null when nothing unfinished has a time", () => {
    expect(ticketEta([{ kds_status: "queued", eta_at: null }])).toBeNull();
    expect(ticketEta([])).toBeNull();
  });
});

describe("prep minutes", () => {
  it("accepts 1 to 240 whole minutes", () => {
    for (const m of [1, 5, 240]) expect(isValidPrepMinutes(m)).toBe(true);
    for (const m of [0, -1, 241, 1.5, Number.NaN]) expect(isValidPrepMinutes(m)).toBe(false);
  });

  it("offers presets that are all valid, smallest first", () => {
    expect([...PREP_PRESETS_MIN]).toEqual([...PREP_PRESETS_MIN].sort((a, b) => a - b));
    expect(PREP_PRESETS_MIN.every(isValidPrepMinutes)).toBe(true);
  });
});
