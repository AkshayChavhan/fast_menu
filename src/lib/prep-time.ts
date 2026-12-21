// The chef's time estimate for a dish (kitchen screen). The database stores
// when the dish should be ready (order_items.eta_at); everything here turns
// that into words for the screen.

export const PREP_PRESETS_MIN = [5, 10, 15, 20, 30, 45] as const;
export const PREP_MIN = 1;
export const PREP_MAX = 240;

export function isValidPrepMinutes(n: number): boolean {
  return Number.isInteger(n) && n >= PREP_MIN && n <= PREP_MAX;
}

// Whole minutes until the dish is due: positive means time left, zero or
// negative means it is that many minutes late. Rounded up, so "1 min left"
// holds until the last second instead of flipping to "0".
export function minutesLeft(etaAt: string, nowMs: number): number {
  // `|| 0` turns the -0 that Math.ceil gives for a few seconds late into 0.
  return Math.ceil((new Date(etaAt).getTime() - nowMs) / 60000) || 0;
}

export interface PrepStatus {
  label: string;
  late: boolean;
}

export function prepStatus(prepMinutes: number, etaAt: string, nowMs: number | null): PrepStatus {
  // Before the browser has a clock to compare with, just say what was set.
  if (nowMs === null) return { label: `${prepMinutes} min`, late: false };
  const left = minutesLeft(etaAt, nowMs);
  if (left > 0) return { label: `${prepMinutes} min · ${left} left`, late: false };
  if (left === 0) return { label: `${prepMinutes} min · due now`, late: true };
  return { label: `${prepMinutes} min · ${-left} over`, late: true };
}

interface TimedLine {
  kds_status: string | null;
  eta_at: string | null;
}

// When the last still-cooking line on a ticket should be ready, or null if
// no unfinished line has a time.
export function ticketEta(items: TimedLine[]): string | null {
  let latest: string | null = null;
  for (const i of items) {
    const state = i.kds_status ?? "queued";
    if (!i.eta_at || state === "ready" || state === "served") continue;
    if (latest === null || new Date(i.eta_at) > new Date(latest)) latest = i.eta_at;
  }
  return latest;
}
