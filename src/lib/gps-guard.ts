// GPS Guard: the radius choices, coordinate checks and the browser's
// location request. The distance itself is measured in the database
// (place_order(), migration *_gps_guard.sql) so a guest cannot skip it.

export const RADIUS_PRESETS_M = [10, 25, 50, 100, 200, 500] as const;
export const RADIUS_MIN_M = 5;
export const RADIUS_MAX_M = 2000;
export const DEFAULT_RADIUS_M = 50;

export function formatRadius(metres: number): string {
  return metres >= 1000 && metres % 100 === 0 ? `${metres / 1000} km` : `${metres} m`;
}

export function isValidLatitude(n: number): boolean {
  return Number.isFinite(n) && n >= -90 && n <= 90;
}

export function isValidLongitude(n: number): boolean {
  return Number.isFinite(n) && n >= -180 && n <= 180;
}

// A text field to a number: "" and anything that is not a plain number is
// NaN, so a blank box is never read as 0.
export function parseCoordinate(value: FormDataEntryValue | string | null | undefined): number {
  const s = String(value ?? "").trim();
  if (s === "") return Number.NaN;
  return Number(s);
}

export interface GuestPosition {
  lat: number;
  lng: number;
  // How far off the phone says its fix may be, in metres.
  accuracy: number;
}

export type PositionResult =
  | { ok: true; position: GuestPosition }
  | { ok: false; error: string };

// Asks the phone where it is, once, fresh (no cached position: a guest who
// walked in from the street must not be judged by where they were before).
export function requestPosition(timeoutMs = 15000): Promise<PositionResult> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve({
        ok: false,
        error: "This browser can't share its location, so we can't confirm you're at the restaurant. Please ask a member of staff.",
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve({
          ok: true,
          position: { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy },
        }),
      (e) => {
        const error =
          e.code === e.PERMISSION_DENIED
            ? "Location access is turned off for this page. Allow it in your browser settings, then place the order again."
            : e.code === e.TIMEOUT
              ? "We couldn't get your location in time. Step near a window or outdoors and try again."
              : "We couldn't find your location. Check that location is switched on and try again.";
        resolve({ ok: false, error });
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 },
    );
  });
}
