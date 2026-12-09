"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/authz";
import { Role } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import {
  createOrUpdateLimitedAdmin,
  setLimitedAdminPermissions,
  deleteLimitedAdmin,
} from "@/services/admin-access/limited-admin.service";
import { limitedAdminFormSchema } from "@/lib/validation/limited-admin.schema";

export type LimitedAdminActionState = {
  error?: "invalidInput";
  success?: boolean;
};

function revalidateAdminAccess(locale: Locale) {
  revalidatePath(`/${locale}/dashboard/admin-access`);
}

/** Creates a new limited-admin account (or elevates an existing User
 * with that email) and sets its initial permission checklist, both in
 * one submit — this page is ADMIN-only, see the layout/sidebar gating. */
export async function createLimitedAdminAction(
  locale: Locale,
  _prevState: LimitedAdminActionState,
  formData: FormData,
): Promise<LimitedAdminActionState> {
  await requireRole([Role.ADMIN], locale);

  const parsed = limitedAdminFormSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    permissions: formData.getAll("permissions"),
  });

  if (!parsed.success) {
    return { error: "invalidInput" };
  }

  const user = await createOrUpdateLimitedAdmin(parsed.data);
  await setLimitedAdminPermissions(user.id, parsed.data.permissions);
  revalidateAdminAccess(locale);
  return { success: true };
}

export async function updateLimitedAdminPermissionsAction(
  locale: Locale,
  userId: string,
  _prevState: LimitedAdminActionState,
  formData: FormData,
): Promise<LimitedAdminActionState> {
  await requireRole([Role.ADMIN], locale);

  const permissions = limitedAdminFormSchema.shape.permissions.safeParse(
    formData.getAll("permissions"),
  );
  if (!permissions.success) {
    return { error: "invalidInput" };
  }

  await setLimitedAdminPermissions(userId, permissions.data);
  revalidateAdminAccess(locale);
  return { success: true };
}

export async function deleteLimitedAdminAction(locale: Locale, userId: string) {
  await requireRole([Role.ADMIN], locale);
  await deleteLimitedAdmin(userId);
  revalidateAdminAccess(locale);
}
