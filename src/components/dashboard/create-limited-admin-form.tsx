"use client";

import { useActionState } from "react";
import {
  createLimitedAdminAction,
  type LimitedAdminActionState,
} from "@/actions/dashboard/admin-access/manage-limited-admin";
import type { Locale } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { PermissionChecklist } from "@/components/dashboard/permission-checklist";

export function CreateLimitedAdminForm({ locale }: { locale: Locale }) {
  const action = createLimitedAdminAction.bind(null, locale);
  const [state, formAction, isPending] = useActionState<
    LimitedAdminActionState,
    FormData
  >(action, {});

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>
            Please check your input (name, a valid email, and a password of
            at least 8 characters) and try again.
          </AlertDescription>
        </Alert>
      )}
      {state.success && (
        <Alert>
          <AlertDescription>Account saved.</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>
          <PasswordInput id="password" name="password" required minLength={8} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        If this email already has an account, it will be switched to this
        limited-access role with the password above — otherwise a new
        account is created.
      </p>

      <PermissionChecklist defaultChecked={[]} />

      <Button type="submit" disabled={isPending} className="w-fit">
        Create account
      </Button>
    </form>
  );
}
