// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const h = vi.hoisted(() => ({
  placeOrder: vi.fn(async () => ({ ok: true as const, code: "ABC234" })),
  serviceType: "dine_in" as "dine_in" | "takeaway",
  push: vi.fn(),
}));

vi.mock("@/app/m/[slug]/cart/actions", () => ({ placeOrder: h.placeOrder }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: h.push, refresh: vi.fn() }) }));
vi.mock("@/components/ordering/CartProvider", () => ({
  useCart: () => ({
    ready: true,
    count: 1,
    subtotalCents: 4000,
    cart: {
      slug: "near-cafe",
      serviceType: h.serviceType,
      note: "",
      updatedAt: 0,
      lines: [
        {
          key: "k1",
          dishId: "11111111-1111-1111-1111-111111111111",
          name: "Chai",
          unitPriceCents: 4000,
          quantity: 1,
          note: null,
          variantOptionId: null,
          addonOptionIds: [],
          optionSummary: "",
        },
      ],
    },
    clear: vi.fn(),
    setNote: vi.fn(),
    setQty: vi.fn(),
    setService: vi.fn(),
    setOrderNote: vi.fn(),
  }),
}));

import { CartPage } from "@/components/ordering/CartPage";

function geolocation(impl: (ok: PositionCallback, fail: PositionErrorCallback) => void) {
  Object.defineProperty(globalThis.navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition: vi.fn(impl) },
  });
  return (globalThis.navigator.geolocation as unknown as { getCurrentPosition: ReturnType<typeof vi.fn> })
    .getCurrentPosition;
}

function renderCart(gpsRadiusM: number | null) {
  return render(
    <CartPage
      slug="near-cafe"
      currency="INR"
      locale="en"
      tableToken={null}
      tableLabel={null}
      allowTakeaway
      paused={false}
      pauseMessage={null}
      menuHref="/m/near-cafe"
      gpsRadiusM={gpsRadiusM}
    />,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  h.serviceType = "dine_in";
});
afterEach(cleanup);

describe("CartPage with GPS Guard", () => {
  it("asks the phone where it is and sends the position with the order", async () => {
    const get = geolocation((ok) =>
      ok({ coords: { latitude: 19.0002, longitude: 73.0, accuracy: 7 } } as GeolocationPosition),
    );
    renderCart(50);
    expect(screen.queryByText(/within 50 m/)).not.toBeNull();

    await userEvent.click(screen.getByRole("button", { name: /Place order/ }));

    expect(get).toHaveBeenCalledTimes(1);
    expect(get.mock.calls[0][2]).toMatchObject({ enableHighAccuracy: true, maximumAge: 0 });
    expect(h.placeOrder).toHaveBeenCalledWith(
      expect.objectContaining({ location: { lat: 19.0002, lng: 73.0, accuracy: 7 } }),
    );
  });

  it("does not place the order when location is refused, and says how to fix it", async () => {
    geolocation((_ok, fail) =>
      fail({ code: 1, PERMISSION_DENIED: 1, TIMEOUT: 3, POSITION_UNAVAILABLE: 2, message: "" } as GeolocationPositionError),
    );
    renderCart(50);
    await userEvent.click(screen.getByRole("button", { name: /Place order/ }));

    expect(h.placeOrder).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toMatch(/Location access is turned off/);
  });

  it("never asks a parcel order for a location", async () => {
    h.serviceType = "takeaway";
    const get = geolocation(() => {});
    renderCart(50);
    expect(screen.queryByText(/within 50 m/)).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: /Place order/ }));
    expect(get).not.toHaveBeenCalled();
    expect(h.placeOrder).toHaveBeenCalledWith(expect.objectContaining({ location: null }));
  });

  it("does not ask when the restaurant has the guard off", async () => {
    const get = geolocation(() => {});
    renderCart(null);
    await userEvent.click(screen.getByRole("button", { name: /Place order/ }));
    expect(get).not.toHaveBeenCalled();
    expect(h.placeOrder).toHaveBeenCalledWith(expect.objectContaining({ location: null }));
  });
});
