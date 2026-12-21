import { describe, expect, it } from "vitest";

import {
  RADIUS_MAX_M,
  RADIUS_MIN_M,
  RADIUS_PRESETS_M,
  formatRadius,
  isValidLatitude,
  isValidLongitude,
  parseCoordinate,
} from "@/lib/gps-guard";

describe("radius", () => {
  it("offers presets inside the allowed range, smallest first", () => {
    expect([...RADIUS_PRESETS_M]).toEqual([...RADIUS_PRESETS_M].sort((a, b) => a - b));
    for (const m of RADIUS_PRESETS_M) {
      expect(m).toBeGreaterThanOrEqual(RADIUS_MIN_M);
      expect(m).toBeLessThanOrEqual(RADIUS_MAX_M);
    }
    expect(RADIUS_PRESETS_M).toContain(10);
    expect(RADIUS_PRESETS_M).toContain(50);
    expect(RADIUS_PRESETS_M).toContain(100);
  });

  it("writes a distance the way a guest reads it", () => {
    expect(formatRadius(10)).toBe("10 m");
    expect(formatRadius(500)).toBe("500 m");
    expect(formatRadius(1000)).toBe("1 km");
    expect(formatRadius(1500)).toBe("1.5 km");
    expect(formatRadius(1250)).toBe("1250 m");
  });
});

describe("coordinates", () => {
  it("reads a blank box as missing, never as 0", () => {
    expect(parseCoordinate("")).toBeNaN();
    expect(parseCoordinate("   ")).toBeNaN();
    expect(parseCoordinate(null)).toBeNaN();
    expect(parseCoordinate(undefined)).toBeNaN();
    expect(parseCoordinate("abc")).toBeNaN();
    expect(parseCoordinate(" 19.076090 ")).toBeCloseTo(19.07609);
    expect(parseCoordinate("0")).toBe(0);
  });

  it("accepts real latitudes and longitudes only", () => {
    expect(isValidLatitude(0)).toBe(true);
    expect(isValidLatitude(-90)).toBe(true);
    expect(isValidLatitude(90.0001)).toBe(false);
    expect(isValidLatitude(Number.NaN)).toBe(false);
    expect(isValidLatitude(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isValidLongitude(180)).toBe(true);
    expect(isValidLongitude(-180.5)).toBe(false);
    expect(isValidLongitude(Number.NaN)).toBe(false);
  });
});
