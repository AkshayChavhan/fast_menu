// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { RestaurantStaff } from "@/types/db";

const actions = vi.hoisted(() => ({
  createStaff: vi.fn(async () => ({ ok: true as const })),
  deleteStaff: vi.fn(),
  resetStaffPassword: vi.fn(async () => ({ ok: true as const })),
  setStaffActive: vi.fn(async () => ({ ok: true as const })),
  setStaffAvatar: vi.fn(),
}));

vi.mock("@/app/dashboard/staff/actions", () => actions);
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/components/dashboard/ImageUpload", () => ({
  ImageUpload: () => null,
  discardImage: vi.fn(),
}));

import { StaffManager } from "@/components/dashboard/staff/StaffManager";

const RID = "11111111-1111-1111-1111-111111111111";

function member(over: Partial<RestaurantStaff>): RestaurantStaff {
  return {
    id: "s1",
    restaurant_id: RID,
    user_id: "u1",
    role: "waiter",
    display_name: "Ravi",
    email: "ravi@example.com",
    avatar_url: null,
    is_active: true,
    created_by: null,
    created_at: "",
    updated_at: "",
    ...over,
  };
}

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("StaffManager activation", () => {
  it("offers Deactivate on an active account and acts at once", async () => {
    render(<StaffManager restaurantId={RID} actorRole="owner" staff={[member({})]} />);
    await userEvent.click(screen.getByRole("button", { name: "Deactivate Ravi" }));
    expect(actions.setStaffActive).toHaveBeenCalledWith({
      restaurantId: RID,
      staffId: "s1",
      isActive: false,
    });
  });

  it("makes Activate ask for a strong password, then activates with it", async () => {
    render(
      <StaffManager
        restaurantId={RID}
        actorRole="owner"
        staff={[member({ is_active: false })]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Activate Ravi" }));
    expect(actions.setStaffActive).not.toHaveBeenCalled();

    const dialog = screen.getByRole("dialog");
    const submit = within(dialog).getByRole("button", { name: "Set password & activate" });
    expect((submit as HTMLButtonElement).disabled).toBe(true);

    const field = within(dialog).getByLabelText("New password");
    await userEvent.type(field, "weakpass");
    expect((submit as HTMLButtonElement).disabled).toBe(true);

    await userEvent.clear(field);
    await userEvent.type(field, "Str0ng-Pass#1");
    expect((submit as HTMLButtonElement).disabled).toBe(false);
    await userEvent.click(submit);

    expect(actions.resetStaffPassword).toHaveBeenCalledWith({
      restaurantId: RID,
      staffId: "s1",
      password: "Str0ng-Pass#1",
      activate: true,
    });
  });

  it("starts the plain Password dialog empty and does not activate", async () => {
    render(<StaffManager restaurantId={RID} actorRole="owner" staff={[member({})]} />);
    await userEvent.click(screen.getByRole("button", { name: /Password/ }));
    const field = screen.getByLabelText("New password");
    expect((field as HTMLInputElement).value).toBe("");
    await userEvent.type(field, "Str0ng-Pass#1");
    await userEvent.click(screen.getByRole("button", { name: "Set password" }));
    expect(actions.resetStaffPassword).toHaveBeenCalledWith(
      expect.objectContaining({ activate: false }),
    );
  });
});

describe("Add staff form", () => {
  async function open() {
    render(<StaffManager restaurantId={RID} actorRole="owner" staff={[]} />);
    await userEvent.click(screen.getByRole("button", { name: /Add staff/ }));
    return screen.getByRole("dialog");
  }

  it("flags a badly shaped email and does not submit it", async () => {
    const dialog = await open();
    await userEvent.type(within(dialog).getByLabelText("Name"), "Asha");
    await userEvent.type(within(dialog).getByLabelText("Login email"), "asha@example");
    await userEvent.tab();
    expect(within(dialog).queryByText(/Enter a valid email address/)).not.toBeNull();

    await userEvent.click(within(dialog).getByRole("button", { name: "Create account" }));
    expect(actions.createStaff).not.toHaveBeenCalled();
  });

  it("creates the account with no password when the field is left empty", async () => {
    const dialog = await open();
    await userEvent.type(within(dialog).getByLabelText("Name"), "Asha");
    await userEvent.type(within(dialog).getByLabelText("Login email"), "asha@example.com");
    expect(within(dialog).queryByText(/created deactivated/)).not.toBeNull();
    await userEvent.click(within(dialog).getByRole("button", { name: "Create account" }));
    expect(actions.createStaff).toHaveBeenCalledWith(
      expect.objectContaining({ email: "asha@example.com", password: "" }),
    );
  });

  it("refuses a weak password that was typed", async () => {
    const dialog = await open();
    await userEvent.type(within(dialog).getByLabelText("Name"), "Asha");
    await userEvent.type(within(dialog).getByLabelText("Login email"), "asha@example.com");
    await userEvent.type(within(dialog).getByLabelText("Password"), "weak");
    await userEvent.click(within(dialog).getByRole("button", { name: "Create account" }));
    expect(actions.createStaff).not.toHaveBeenCalled();
    expect(within(dialog).getByRole("alert").textContent).toMatch(/stronger password/);
  });
});
