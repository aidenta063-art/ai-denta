"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/authz";
import { AdminPermission, Role } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import { prisma } from "@/lib/prisma";
import { deleteUser } from "@/services/users/user.service";

export async function deleteUserAction(locale: Locale, userId: string) {
  const session = await requirePermission(AdminPermission.USERS, locale);

  if (session.user.id === userId) {
    return;
  }

  // LIMITED_STAFF accounts granted USERS may only remove ordinary
  // customer accounts — never an ADMIN/STAFF/LIMITED_STAFF account,
  // which would otherwise let a limited account remove the real admin.
  if (session.user.role === Role.LIMITED_STAFF) {
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!target || target.role !== Role.CLIENT) {
      return;
    }
  }

  await deleteUser(userId);
  revalidatePath(`/${locale}/dashboard/users`);
}
