import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { Role, type AdminPermission } from "@/generated/prisma/enums";

/**
 * Guards a Server Component/Action to the given roles. Redirects to the
 * locale-aware login page (unauthenticated) or homepage (wrong role) rather
 * than throwing, since these are called from page/layout render paths.
 */
export async function requireRole(allowedRoles: Role[], locale: Locale) {
  const session = await auth();

  if (!session?.user) {
    redirect({ href: "/login", locale });
  }

  if (!allowedRoles.includes(session!.user.role)) {
    redirect({ href: "/", locale });
  }

  return session!;
}

/** ADMIN/STAFF always pass (unchanged full access); LIMITED_STAFF only
 * passes if granted this exact permission; anyone else is denied. No
 * redirect — plain boolean, for route handlers (which answer with JSON,
 * not a redirect) as well as requirePermission below. */
export async function hasPermission(
  session: Session,
  permission: AdminPermission,
): Promise<boolean> {
  const role = session.user.role;
  if (role === Role.ADMIN || role === Role.STAFF) return true;
  if (role !== Role.LIMITED_STAFF) return false;

  const granted = await prisma.userPermission.findUnique({
    where: { userId_permission: { userId: session.user.id, permission } },
  });
  return granted !== null;
}

/** For the shared media-upload endpoints: they're generic infrastructure
 * used by most content pages and don't know which specific page an
 * upload is for, so they can't check one exact AdminPermission. Gating
 * on "has been granted at least one permission" still closes the real
 * gap — a LIMITED_STAFF account with nothing granted at all must not be
 * able to upload (and so consume storage, or get a public R2 URL) via
 * these routes, even though the resulting file wouldn't be attached to
 * anything without a further, properly-gated save action. */
export async function hasAnyPermission(session: Session): Promise<boolean> {
  const role = session.user.role;
  if (role === Role.ADMIN || role === Role.STAFF) return true;
  if (role !== Role.LIMITED_STAFF) return false;

  const count = await prisma.userPermission.count({
    where: { userId: session.user.id },
  });
  return count > 0;
}

/**
 * Guards a Server Component/Action to one specific dashboard
 * page/feature. ADMIN and STAFF always pass (unchanged, full access,
 * same as requireRole everywhere else in the dashboard) — only
 * LIMITED_STAFF is actually checked against their granted
 * UserPermission rows. Redirects the same way requireRole does.
 */
export async function requirePermission(
  permission: AdminPermission,
  locale: Locale,
) {
  const session = await auth();

  if (!session?.user) {
    redirect({ href: "/login", locale });
  }

  if (!(await hasPermission(session!, permission))) {
    redirect({ href: "/", locale });
  }

  return session!;
}

/** `"all"` for ADMIN/STAFF (unchanged full access), or the exact set of
 * dashboard pages a LIMITED_STAFF user can reach — used to filter the
 * sidebar and the Content index down to only what they're allowed to
 * open, instead of showing links that just redirect them away. */
export async function getPermissionSet(
  session: Session,
): Promise<"all" | Set<AdminPermission>> {
  if (session.user.role === Role.ADMIN || session.user.role === Role.STAFF) {
    return "all";
  }

  const rows = await prisma.userPermission.findMany({
    where: { userId: session.user.id },
    select: { permission: true },
  });
  return new Set(rows.map((r) => r.permission));
}

/**
 * Guards a per-record page (booking/order confirmation, etc.) so only the
 * record's owner or staff can view it. Unauthenticated visitors go to
 * login (recoverable — e.g. a session that expired mid-flow); an
 * authenticated visitor who isn't the owner gets a 404 rather than a
 * redirect, so the response can't be used to confirm the record exists.
 * Records created before login was made mandatory have no `userId` and
 * so are only viewable by staff.
 */
export async function requireOwnerOrStaff(
  resourceUserId: string | null,
  staffRoles: Role[],
  locale: Locale,
) {
  const session = await auth();

  if (!session?.user) {
    redirect({ href: "/login", locale });
  }

  const isOwner =
    resourceUserId !== null && session!.user.id === resourceUserId;
  const isStaff = staffRoles.includes(session!.user.role);

  if (!isOwner && !isStaff) {
    notFound();
  }

  return session!;
}
