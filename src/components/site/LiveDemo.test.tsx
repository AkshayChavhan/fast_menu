// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";

import { LiveDemo } from "@/components/site/LiveDemo";

afterEach(cleanup);

const guest = (id: string) => screen.getByTestId(`guest-${id}`).textContent;

describe("LiveDemo", () => {
  it("shows a new price on the guest's phone", () => {
    render(<LiveDemo />);
    fireEvent.click(screen.getByLabelText("Raise the price of Tomato soup"));
    expect(guest("tomato")).toContain("₹230");
    expect(guest("coconut")).toContain("₹260");
    expect(screen.getByRole("status").textContent).toBe("Tomato soup is now ₹230.");
  });

  it("marks a dish sold out and brings it back", () => {
    render(<LiveDemo />);
    const toggle = screen.getByRole("switch", { name: "Coconut soup sold out today" });
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(guest("coconut")).toContain("Sold out");
    fireEvent.click(toggle);
    expect(guest("coconut")).not.toContain("Sold out");
    expect(screen.getByRole("status").textContent).toBe("Coconut soup is back on the menu.");
  });

  it("never lowers a price to nothing", () => {
    render(<LiveDemo />);
    const lower = screen.getByLabelText("Lower the price of Tomato soup");
    for (let i = 0; i < 40; i++) fireEvent.click(lower);
    expect(guest("tomato")).toContain("₹10");
  });
});
