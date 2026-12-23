// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { SiteThemeToggle } from "@/components/SiteThemeToggle";
import { SITE_THEME_STORAGE_KEY, THEME_STORAGE_KEY } from "@/lib/theme";

describe("SiteThemeToggle", () => {
  afterEach(() => {
    cleanup();
    document.documentElement.className = "";
    localStorage.clear();
  });

  it("starts dark, switches to light and back, leaving the menu's choice alone", async () => {
    render(<SiteThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));
    expect(document.documentElement.classList.contains("site-light")).toBe(true);
    expect(localStorage.getItem(SITE_THEME_STORAGE_KEY)).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    fireEvent.click(await screen.findByRole("button", { name: "Switch to dark mode" }));
    expect(document.documentElement.classList.contains("site-light")).toBe(false);
  });
});
