"use client";

import { useActionState } from "react";
import {
  saveFreePdfAccessDurationAction,
  type FreePdfAccessDurationActionState,
} from "@/actions/dashboard/content/free-pdf-access";
import type { Locale } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function FreePdfAccessDurationForm({
  locale,
  defaultSeconds,
}: {
  locale: Locale;
  defaultSeconds: number;
}) {
  const action = saveFreePdfAccessDurationAction.bind(null, locale);
  const [state, formAction, isPending] = useActionState<
    FreePdfAccessDurationActionState,
    FormData
  >(action, {});

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>
            Please enter a number of seconds between 0 and 300.
          </AlertDescription>
        </Alert>
      )}
      {state.success && (
        <Alert>
          <AlertDescription>Saved.</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2 sm:w-48">
        <Label htmlFor="revealSeconds">Wait time (seconds)</Label>
        <Input
          id="revealSeconds"
          name="revealSeconds"
          type="number"
          min={0}
          max={300}
          defaultValue={defaultSeconds}
          required
        />
      </div>

      <Button type="submit" disabled={isPending} className="w-fit">
        Save
      </Button>
    </form>
  );
}
