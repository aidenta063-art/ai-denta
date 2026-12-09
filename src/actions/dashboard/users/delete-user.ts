"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/authz";
import { AdminPermission } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import { deleteUser } from "@/services/users/user.service";

export async function deleteUserAction(locale: Locale, userId: string) {
  const session = await requirePermission(AdminPermission.USERS, locale);

  if (session.user.id === userId) {
    return;
  }

  await deleteUser(userId);
  revalidatePath(`/${locale}/dashboard/users`);
}
