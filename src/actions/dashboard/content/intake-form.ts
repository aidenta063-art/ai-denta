"use server";

import { updateTag, revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/authz";
import { AdminPermission, ConsultationKind } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import { intakeFormConfigInputSchema } from "@/lib/validation/intake-form-config.schema";
import {
  assignIntakeKeys,
  saveIntakeFormSteps,
  intakeFormCacheTag,
} from "@/services/content/intake-form.service";

export type IntakeFormBuilderState = { error?: boolean; success?: boolean };

export async function saveIntakeFormStepsAction(
  locale: Locale,
  kind: ConsultationKind,
  _prevState: IntakeFormBuilderState,
  formData: FormData,
): Promise<IntakeFormBuilderState> {
  const session = await requirePermission(
    kind === ConsultationKind.FREE
      ? AdminPermission.CONTENT_INTAKE_FORM_FREE
      : AdminPermission.CONTENT_INTAKE_FORM_PAID,
    locale,
  );

  const raw = formData.get("stepsJson");
  if (typeof raw !== "string") return { error: true };

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    return { error: true };
  }

  const parsed = intakeFormConfigInputSchema.safeParse(parsedJson);
  if (!parsed.success) return { error: true };

  const steps = assignIntakeKeys(parsed.data);
  await saveIntakeFormSteps(kind, steps, session.user.id);

  updateTag(intakeFormCacheTag(kind));
  const path = kind === ConsultationKind.FREE ? "free" : "paid";
  revalidatePath(`/${locale}/dashboard/content/intake-form/${path}`);

  return { success: true };
}
