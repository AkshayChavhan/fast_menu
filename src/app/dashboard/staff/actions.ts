"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireRestaurantAccess, ensureStaffRoom, type ActionResult } from "../lib";
import { createAdminClient } from "@/lib/supabase/admin";
import { removeRestaurantImages } from "@/lib/storage-cleanup";
import { canManageRole } from "@/lib/permissions";
import { EMAIL_MESSAGE, PASSWORD_MAX, isValidEmail, passwordError } from "@/lib/credentials";
import { STAFF_ROLES, type RestaurantStaff, type StaffRole } from "@/types/db";

// Staff accounts are ordinary Supabase users created by an owner or manager
// through the Auth Admin API. Every action here:
//   1. checks the actor holds staff:manage at this restaurant,
//   2. checks the actor may touch the *target* role (owners manage every
//      role; managers manage everyone below manager),
//   3. writes the restaurant_staff row with the actor's own client, so RLS
//      enforces the same rules a second time,
//   4. only then touches auth.users with the service role.

// A strong password: length, upper and lower case, a number and a symbol
// (see lib/credentials). The forms show the same rules while typing; this is
// the check that counts.
const passwordField = z
  .string()
  .max(PASSWORD_MAX, "Password is too long")
  .superRefine((value, ctx) => {
    const problem = passwordError(value);
    if (problem) ctx.addIssue({ code: z.ZodIssueCode.custom, message: problem });
  });

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .refine(isValidEmail, EMAIL_MESSAGE);

const createSchema = z.object({
  restaurantId: z.string().uuid(),
  displayName: z.string().trim().min(1, "Name is required").max(80),
  email: emailField,
  // Optional: an account created without one has no way to sign in, so it
  // starts deactivated until someone sets a password for it.
  password: passwordField.optional().or(z.literal("")),
  role: z.enum(STAFF_ROLES),
  // Public URL from a direct-to-storage upload (see ImageUpload), when the
  // admin picked a photo while creating the account.
  avatarUrl: z.string().url().max(2048).nullable().optional(),
});

export async function createStaff(input: {
  restaurantId: string;
  displayName: string;
  email: string;
  password?: string;
  role: StaffRole;
  avatarUrl?: string | null;
}): Promise<ActionResult> {
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { restaurantId, displayName, email, role, avatarUrl } = parsed.data;
  // No password: the account is created switched off, with a random one that
  // nobody is ever told. Setting a password is what switches it on.
  const hasPassword = Boolean(parsed.data.password);
  const password = parsed.data.password || randomBytes(32).toString("base64url");

  const guard = await requireRestaurantAccess(restaurantId, "staff:manage");
  if (!guard.ok) return { ok: false, error: guard.error };
  if (!canManageRole(guard.role, role)) {
    return { ok: false, error: "Only the owner can add managers" };
  }

  // Before the admin client touches auth.users: a seat check that ran after
  // createUser() would reject the hire and leave an orphaned login behind.
  // A switched-off account takes no seat until it is activated.
  if (hasPassword) {
    const room = await ensureStaffRoom(guard.supabase, restaurantId);
    if (!room.ok) return room;
  }

  const admin = createAdminClient();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    // Staff never receive a confirmation email; the admin sets the password
    // and hands it over.
    email_confirm: true,
    // handle_new_user() reads app_role so this account gets no restaurant
    // of its own. The Auth server writes app_metadata only after the row
    // is inserted, so the hint has to travel in user_metadata as well;
    // the role itself is still trusted from app_metadata only.
    user_metadata: { full_name: displayName, app_role: role },
    app_metadata: { app_role: role },
  });

  if (createError || !created.user) {
    const message = createError?.message ?? "Could not create the account";
    if (/already|exists|registered/i.test(message)) {
      return { ok: false, error: "An account with this email already exists." };
    }
    return { ok: false, error: message };
  }

  // Belt and braces: a database that has not run the migration honouring
  // user_metadata still provisions a starter restaurant, and a staff login
  // that owns one lands in the dashboard instead of its app.
  await admin.from("restaurants").delete().eq("owner_id", created.user.id);

  const { error: rowError } = await guard.supabase.from("restaurant_staff").insert({
    restaurant_id: restaurantId,
    user_id: created.user.id,
    role,
    display_name: displayName,
    email,
    avatar_url: avatarUrl ?? null,
    is_active: hasPassword,
    created_by: guard.userId,
  });

  if (rowError) {
    // Don't leave an orphan login behind.
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: rowError.message };
  }

  revalidatePath("/dashboard/staff");
  return { ok: true };
}

// Load the target row through the actor's client; RLS hides rows the actor
// may not see, and canManageRole() stops a manager from touching a manager.
async function loadManagedStaff(
  guard: Extract<Awaited<ReturnType<typeof requireRestaurantAccess>>, { ok: true }>,
  restaurantId: string,
  staffId: string,
): Promise<
  | { ok: true; staff: Pick<RestaurantStaff, "id" | "user_id" | "role" | "avatar_url"> }
  | { ok: false; error: string }
> {
  const { data } = await guard.supabase
    .from("restaurant_staff")
    .select("id, user_id, role, avatar_url")
    .eq("id", staffId)
    .eq("restaurant_id", restaurantId)
    .maybeSingle<Pick<RestaurantStaff, "id" | "user_id" | "role" | "avatar_url">>();

  if (!data) return { ok: false, error: "Staff member not found" };
  if (!canManageRole(guard.role, data.role)) {
    return { ok: false, error: "Only the owner can change a manager" };
  }
  return { ok: true, staff: data };
}

const targetSchema = z.object({
  restaurantId: z.string().uuid(),
  staffId: z.string().uuid(),
});

export async function setStaffActive(input: {
  restaurantId: string;
  staffId: string;
  isActive: boolean;
}): Promise<ActionResult> {
  const parsed = targetSchema
    .extend({ isActive: z.boolean() })
    .safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input" };
  const { restaurantId, staffId, isActive } = parsed.data;

  const guard = await requireRestaurantAccess(restaurantId, "staff:manage");
  if (!guard.ok) return { ok: false, error: guard.error };

  // Switching an account on needs a password set for it in the same step
  // (resetStaffPassword with activate); only switching off happens here.
  if (isActive) {
    return { ok: false, error: "Set a password to activate this account." };
  }

  const target = await loadManagedStaff(guard, restaurantId, staffId);
  if (!target.ok) return target;

  const { error } = await guard.supabase
    .from("restaurant_staff")
    .update({ is_active: isActive })
    .eq("id", staffId)
    .eq("restaurant_id", restaurantId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/staff");
  return { ok: true };
}

// The photo itself is uploaded straight to Storage by the browser (see
// ImageUpload); like the logo, the row only stores the resulting public URL.
// null clears it.
const avatarSchema = targetSchema.extend({
  avatarUrl: z.string().url().max(2048).nullable(),
});

export async function setStaffAvatar(input: {
  restaurantId: string;
  staffId: string;
  avatarUrl: string | null;
}): Promise<ActionResult> {
  const parsed = avatarSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid photo URL" };
  const { restaurantId, staffId, avatarUrl } = parsed.data;

  const guard = await requireRestaurantAccess(restaurantId, "staff:manage");
  if (!guard.ok) return { ok: false, error: guard.error };

  const target = await loadManagedStaff(guard, restaurantId, staffId);
  if (!target.ok) return target;

  const { error } = await guard.supabase
    .from("restaurant_staff")
    .update({ avatar_url: avatarUrl })
    .eq("id", staffId)
    .eq("restaurant_id", restaurantId);

  if (error) return { ok: false, error: error.message };

  // The previous photo is unreferenced now; drop it rather than let it pile up.
  await removeRestaurantImages(guard.supabase, restaurantId, [target.staff.avatar_url], avatarUrl);

  revalidatePath("/dashboard/staff");
  return { ok: true };
}

// activate: also switch the account on once the password is stored. This is
// the only way to activate one.
export async function resetStaffPassword(input: {
  restaurantId: string;
  staffId: string;
  password: string;
  activate?: boolean;
}): Promise<ActionResult> {
  const parsed = targetSchema
    .extend({ password: passwordField, activate: z.boolean().optional() })
    .safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { restaurantId, staffId, password, activate } = parsed.data;

  const guard = await requireRestaurantAccess(restaurantId, "staff:manage");
  if (!guard.ok) return { ok: false, error: guard.error };

  const target = await loadManagedStaff(guard, restaurantId, staffId);
  if (!target.ok) return target;

  // Deactivate -> hire someone else -> reactivate is a way past the seat
  // limit, so switching someone on counts as taking a seat. Checked before
  // the password changes, so a refusal leaves everything as it was.
  if (activate) {
    const room = await ensureStaffRoom(guard.supabase, restaurantId);
    if (!room.ok) return room;
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(target.staff.user_id, {
    password,
  });
  if (error) return { ok: false, error: error.message };

  if (activate) {
    // The password goes first: if this fails the account stays off.
    const { error: activateError } = await guard.supabase
      .from("restaurant_staff")
      .update({ is_active: true })
      .eq("id", staffId)
      .eq("restaurant_id", restaurantId);
    if (activateError) return { ok: false, error: activateError.message };
  }

  revalidatePath("/dashboard/staff");
  return { ok: true };
}

export async function deleteStaff(input: {
  restaurantId: string;
  staffId: string;
}): Promise<ActionResult> {
  const parsed = targetSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input" };
  const { restaurantId, staffId } = parsed.data;

  const guard = await requireRestaurantAccess(restaurantId, "staff:manage");
  if (!guard.ok) return { ok: false, error: guard.error };

  const target = await loadManagedStaff(guard, restaurantId, staffId);
  if (!target.ok) return target;

  // Deleting the auth user cascades to restaurant_staff and profiles.
  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(target.staff.user_id);
  if (error) return { ok: false, error: error.message };

  await removeRestaurantImages(guard.supabase, restaurantId, [target.staff.avatar_url]);

  revalidatePath("/dashboard/staff");
  return { ok: true };
}
