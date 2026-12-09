import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { requireRole } from "@/lib/authz";
import { Role } from "@/generated/prisma/enums";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { listLimitedAdmins } from "@/services/admin-access/limited-admin.service";
import { deleteLimitedAdminAction } from "@/actions/dashboard/admin-access/manage-limited-admin";
import { CreateLimitedAdminForm } from "@/components/dashboard/create-limited-admin-form";
import { LimitedAdminPermissionsForm } from "@/components/dashboard/limited-admin-permissions-form";

export default async function AdminAccessPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  // ADMIN only — not STAFF, not LIMITED_STAFF — so a compromised staff
  // or limited-staff account can never grant itself (or anyone else)
  // more access than the real admin gave it.
  await requireRole([Role.ADMIN], locale);

  const limitedAdmins = await listLimitedAdmins();
  const removeAction = deleteLimitedAdminAction.bind(null, locale);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold text-foreground">
          Other Admins
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Accounts that can log in to this dashboard but only reach the
          specific pages you tick below for them — everything else
          redirects them away. Only you (a full Admin) can see or change
          this page.
        </p>
      </div>

      {limitedAdmins.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No limited-access accounts yet — create one below.
        </p>
      )}

      {limitedAdmins.map((admin) => (
        <Card key={admin.id}>
          <CardHeader>
            <CardTitle className="text-base">
              {admin.name ?? admin.email}
              <span className="ms-2 text-xs font-normal text-muted-foreground">
                {admin.email}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <LimitedAdminPermissionsForm
              locale={locale}
              userId={admin.id}
              defaultChecked={admin.permissions.map((p) => p.permission)}
            />
            <form action={removeAction.bind(null, admin.id)}>
              <Button size="sm" variant="destructive" type="submit">
                Delete account
              </Button>
            </form>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create a limited-access account</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateLimitedAdminForm locale={locale} />
        </CardContent>
      </Card>
    </div>
  );
}
