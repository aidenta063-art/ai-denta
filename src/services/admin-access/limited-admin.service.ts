import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { Role, type AdminPermission } from "@/generated/prisma/enums";

export async function listLimitedAdmins() {
  return prisma.user.findMany({
    where: { role: Role.LIMITED_STAFF },
    include: { permissions: { select: { permission: true } } },
    orderBy: { createdAt: "desc" },
  });
}

/** Find-or-create by email, same pattern as
 * findOrCreateUserForFreePdfLead — if that address already has an
 * account (of any role), it's elevated to LIMITED_STAFF with the new
 * password rather than erroring, since an admin typing a real person's
 * email here is clearly intentional. */
export async function createOrUpdateLimitedAdmin(input: {
  name: string;
  email: string;
  password: string;
}) {
  const passwordHash = await bcrypt.hash(input.password, 12);

  return prisma.user.upsert({
    where: { email: input.email },
    update: {
      name: input.name,
      passwordHash,
      role: Role.LIMITED_STAFF,
    },
    create: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: Role.LIMITED_STAFF,
    },
  });
}

/** Replaces this user's whole permission set with exactly the given
 * list — simplest correct approach given the small cardinality (under
 * 30 possible permissions), and avoids any risk of a stale row lingering
 * from a previous save. */
export async function setLimitedAdminPermissions(
  userId: string,
  permissions: AdminPermission[],
) {
  await prisma.$transaction([
    prisma.userPermission.deleteMany({ where: { userId } }),
    prisma.userPermission.createMany({
      data: permissions.map((permission) => ({ userId, permission })),
    }),
  ]);
}

export async function deleteLimitedAdmin(userId: string) {
  await prisma.user.delete({ where: { id: userId, role: Role.LIMITED_STAFF } });
}
