// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";

import LandingPage from "@/app/(site)/page";
import { SUPPORTED_LOCALES } from "@/lib/constants";
import {
  COMING_SOON,
  ENTERPRISE,
  PLAN_INCLUDES,
  PLAN_PRICE_LABELS,
  PRICING_TERMS,
} from "@/lib/plans";

afterEach(cleanup);

// The public page shows only what is true of the product: no demo restaurant to
// visit, no invented figures, and the prices that are charged.
describe("landing page", () => {
  it("links nowhere near a demo restaurant", () => {
    render(<LandingPage />);
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(hrefs.filter((h) => h?.startsWith("/m/"))).toEqual([]);
    expect(screen.queryByText(/demo/i)).toBeNull();
  });

  it("shows no invented restaurant, dish, or dollar price", () => {
    const { container } = render(<LandingPage />);
    const text = container.textContent ?? "";
    expect(text).not.toContain("Copper Fork");
    expect(text).not.toContain("$");
    expect(text).not.toMatch(/\d+\s*[–-]\s*\d+\s*%/);
  });

  it("quotes the plans, with Enterprise marked as not yet on sale", () => {
    render(<LandingPage />);
    const pricing = document.getElementById("pricing") as HTMLElement;
    const plans = within(pricing).getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(plans).toEqual(["Starter", "Pro", "Enterprise"]);
    expect(pricing.textContent).toContain(`${ENTERPRISE.priceLabel}/year`);
    expect(pricing.textContent).toContain("Coming soon");
    expect(pricing.textContent).toContain(`${PLAN_PRICE_LABELS.starter}/year`);
    expect(pricing.textContent).toContain(`${PLAN_PRICE_LABELS.pro}/year`);
  });

  it("lists exactly what each plan includes", () => {
    render(<LandingPage />);
    const pricing = document.getElementById("pricing") as HTMLElement;
    for (const feature of [
      ...PLAN_INCLUDES.starter,
      ...PLAN_INCLUDES.pro,
      ...ENTERPRISE.includes,
    ]) {
      // A feature named on two plans appears twice.
      expect(within(pricing).getAllByText(feature).length).toBeGreaterThan(0);
    }
    expect(within(pricing).getAllByRole("listitem")).toHaveLength(
      PLAN_INCLUDES.starter.length +
        PLAN_INCLUDES.pro.length +
        ENTERPRISE.includes.length +
        PRICING_TERMS.length +
        COMING_SOON.length,
    );
  });

  it("states the real number of languages and offers no free trial", () => {
    const { container } = render(<LandingPage />);
    const text = container.textContent ?? "";
    expect(text).toContain(`${SUPPORTED_LOCALES.length} languages`);
    expect(text).not.toMatch(/trial|no card/i);
    expect(text).not.toMatch(/\d+\+/);
  });

  it("sends every call to action to sign-up or to the pricing section", () => {
    render(<LandingPage />);
    const cta = screen
      .getAllByRole("link", { name: /see pricing|get started/i })
      .map((a) => a.getAttribute("href"));
    expect(cta.length).toBeGreaterThanOrEqual(5);
    expect(new Set(cta)).toEqual(new Set(["/signup", "#pricing"]));
  });
});
