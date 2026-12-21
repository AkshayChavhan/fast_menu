"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Crosshair, ExternalLink, Loader2 } from "lucide-react";

import type { Restaurant } from "@/types/db";
import { Switch } from "@/components/dashboard/Switch";
import { updateGpsGuard } from "@/app/dashboard/settings/actions";
import type { ActionResult } from "@/app/dashboard/lib";
import {
  RADIUS_MAX_M,
  RADIUS_MIN_M,
  RADIUS_PRESETS_M,
  formatRadius,
  isValidLatitude,
  isValidLongitude,
  parseCoordinate,
  requestPosition,
} from "@/lib/gps-guard";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-neutral-700 dark:bg-neutral-800";

export function GpsGuardCard({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    updateGpsGuard,
    null,
  );

  const [enabled, setEnabled] = useState(restaurant.gps_guard_enabled);
  const [radius, setRadius] = useState(String(restaurant.gps_radius_m));
  const [lat, setLat] = useState(restaurant.latitude === null ? "" : String(restaurant.latitude));
  const [lng, setLng] = useState(restaurant.longitude === null ? "" : String(restaurant.longitude));
  const [locating, setLocating] = useState(false);
  const [locateNote, setLocateNote] = useState<string | null>(null);

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const latN = parseCoordinate(lat);
  const lngN = parseCoordinate(lng);
  const hasLocation = isValidLatitude(latN) && isValidLongitude(lngN);

  async function useMyLocation() {
    setLocating(true);
    setLocateNote(null);
    const res = await requestPosition();
    setLocating(false);
    if (!res.ok) {
      setLocateNote(res.error);
      return;
    }
    // Six decimals is about 10 cm; more is false precision.
    setLat(res.position.lat.toFixed(6));
    setLng(res.position.lng.toFixed(6));
    setLocateNote(
      `Location read, accurate to about ${Math.round(res.position.accuracy)} m. Stand where guests sit, then save.`,
    );
  }

  return (
    <form action={formAction}>
      <input type="hidden" name="restaurantId" value={restaurant.id} />
      <input type="hidden" name="gps_guard_enabled" value={String(enabled)} />

      <section className="rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <div className="border-b border-neutral-100 px-5 py-3 dark:border-neutral-800">
          <h2 className="text-sm font-semibold">GPS Guard</h2>
          <p className="text-xs text-neutral-500">
            Only let guests place a dine-in order when their phone is within a set
            distance of your restaurant.
          </p>
        </div>

        <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
          <div className="flex items-start gap-4 px-5 py-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Check guests&apos; location</p>
              <p className="mt-0.5 text-xs text-neutral-500">
                Guests are asked to share their location when they place a dine-in
                order, and it is refused if they are too far away. Parcel orders and
                orders your waiters take are never checked. Their location is not
                stored.
              </p>
            </div>
            <Switch checked={enabled} onChange={setEnabled} label="Check guests' location" />
          </div>

          <div className="px-5 py-4">
            <p className="mb-2 text-xs font-medium text-neutral-600 dark:text-neutral-300">
              Orders allowed within
            </p>
            <div role="radiogroup" aria-label="Distance" className="flex flex-wrap gap-2">
              {RADIUS_PRESETS_M.map((m) => {
                const on = radius === String(m);
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setRadius(String(m))}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-sm font-semibold transition",
                      on
                        ? "border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-900/30 dark:text-brand-300"
                        : "border-neutral-300 text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800",
                    )}
                  >
                    {formatRadius(m)}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <label htmlFor="gps-radius" className="text-xs text-neutral-500">
                Or a distance of your own
              </label>
              <input
                id="gps-radius"
                name="gps_radius_m"
                type="number"
                inputMode="numeric"
                min={RADIUS_MIN_M}
                max={RADIUS_MAX_M}
                step={1}
                value={radius}
                onChange={(e) => setRadius(e.target.value)}
                className={cn(inputClass, "w-24")}
              />
              <span className="text-xs text-neutral-500">metres</span>
            </div>
            <p className="mt-2 text-[11px] text-neutral-400">
              Phone GPS is good to a few metres outdoors and 10 to 30 indoors. Under
              about 25 m, some guests sitting inside may be turned away; 50 to 100 m
              suits most places.
            </p>
          </div>

          <div className="px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                Restaurant location
              </p>
              <button
                type="button"
                onClick={useMyLocation}
                disabled={locating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-60 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                {locating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                ) : (
                  <Crosshair className="h-3.5 w-3.5" aria-hidden />
                )}
                Use my current location
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="gps-lat" className="mb-1 block text-[11px] text-neutral-500">
                  Latitude
                </label>
                <input
                  id="gps-lat"
                  name="latitude"
                  inputMode="decimal"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="19.076090"
                  autoComplete="off"
                  className={cn(inputClass, "font-mono")}
                />
              </div>
              <div>
                <label htmlFor="gps-lng" className="mb-1 block text-[11px] text-neutral-500">
                  Longitude
                </label>
                <input
                  id="gps-lng"
                  name="longitude"
                  inputMode="decimal"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="72.877426"
                  autoComplete="off"
                  className={cn(inputClass, "font-mono")}
                />
              </div>
            </div>
            <p className="mt-2 text-[11px] text-neutral-400">
              Easiest: open this page on your phone, stand at the centre of your dining
              area and tap the button. Or paste the coordinates from a map.
              {hasLocation ? (
                <>
                  {" "}
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${latN}&mlon=${lngN}#map=19/${latN}/${lngN}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-medium text-brand-600 hover:underline"
                  >
                    Check it on a map <ExternalLink className="h-3 w-3" aria-hidden />
                  </a>
                </>
              ) : null}
            </p>
            {locateNote ? (
              <p role="status" className="mt-2 text-xs text-neutral-600 dark:text-neutral-300">
                {locateNote}
              </p>
            ) : null}
            {enabled && !hasLocation ? (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                GPS Guard needs the restaurant&apos;s location before it can be switched on.
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-neutral-100 px-5 py-3.5 dark:border-neutral-800">
          {state?.ok && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600">
              <Check className="h-3.5 w-3.5" /> Saved
            </span>
          )}
          {state && !state.ok && <span className="text-xs text-red-600">{state.error}</span>}
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            Save GPS Guard
          </button>
        </div>
      </section>
    </form>
  );
}
