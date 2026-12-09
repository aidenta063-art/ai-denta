"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requirePermission } from "@/lib/authz";
import { AdminPermission } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import {
  setFreePdfAccessVideo,
  clearFreePdfAccessVideo,
  saveFreePdfAccessDuration,
  CMS_TAGS,
} from "@/services/content/cms.service";
import { freePdfAccessFormSchema } from "@/lib/validation/cms.schema";

async function revalidateFreePdfAccess(locale: Locale) {
  updateTag(CMS_TAGS.freePdfAccess);
  revalidatePath("/ar");
  revalidatePath("/en");
  revalidatePath(`/${locale}/dashboard/content/free-pdf-access`);
}

export async function setFreePdfAccessVideoAction(locale: Locale, mediaId: string) {
  const session = await requirePermission(AdminPermission.CONTENT_FREE_PDF_ACCESS, locale);
  await setFreePdfAccessVideo(mediaId, session.user.id);
  await revalidateFreePdfAccess(locale);
}

export async function clearFreePdfAccessVideoAction(locale: Locale) {
  await requirePermission(AdminPermission.CONTENT_FREE_PDF_ACCESS, locale);
  await clearFreePdfAccessVideo();
  await revalidateFreePdfAccess(locale);
}

export type FreePdfAccessDurationActionState = {
  error?: "invalidInput";
  success?: boolean;
};

export async function saveFreePdfAccessDurationAction(
  locale: Locale,
  _prevState: FreePdfAccessDurationActionState,
  formData: FormData,
): Promise<FreePdfAccessDurationActionState> {
  const session = await requirePermission(AdminPermission.CONTENT_FREE_PDF_ACCESS, locale);

  const parsed = freePdfAccessFormSchema.safeParse({
    revealSeconds: formData.get("revealSeconds"),
  });
  if (!parsed.success) {
    return { error: "invalidInput" };
  }

  await saveFreePdfAccessDuration(parsed.data, session.user.id);
  await revalidateFreePdfAccess(locale);
  return { success: true };
}
