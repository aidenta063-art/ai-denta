"use client";

import { useActionState } from "react";
import {
  updateLimitedAdminPermissionsAction,
  type LimitedAdminActionState,
} from "@/actions/dashboard/admin-access/manage-limited-admin";
import type { Locale } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PermissionChecklist } from "@/components/dashboard/permission-checklist";
import type { AdminPermission } from "@/generated/prisma/enums";

export function LimitedAdminPermissionsForm({
  locale,
  userId,
  defaultChecked,
}: {
  locale: Locale;
  userId: string;
  defaultChecked: AdminPermission[];
}) {
  const action = updateLimitedAdminPermissionsAction.bind(null, locale, userId);
  const [state, formAction, isPending] = useActionState<
    LimitedAdminActionState,
    FormData
  >(action, {});

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>Something went wrong — try again.</AlertDescription>
        </Alert>
      )}
      {state.success && (
        <Alert>
          <AlertDescription>Access updated.</AlertDescription>
        </Alert>
      )}

      <PermissionChecklist defaultChecked={defaultChecked} />

      <Button type="submit" disabled={isPending} className="w-fit">
        Save access
      </Button>
    </form>
  );
}
