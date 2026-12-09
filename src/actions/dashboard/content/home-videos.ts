"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requirePermission } from "@/lib/authz";
import { AdminPermission } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import {
  attachVideoToHomepage,
  detachVideoFromHomepage,
  CMS_TAGS,
} from "@/services/content/cms.service";

async function revalidateHomepage(locale: Locale) {
  updateTag(CMS_TAGS.homeVideos);
  revalidatePath("/ar");
  revalidatePath("/en");
  revalidatePath(`/${locale}/dashboard/content/media`);
}

export async function attachVideoAction(locale: Locale, mediaId: string) {
  const session = await requirePermission(AdminPermission.CONTENT_MEDIA, locale);
  await attachVideoToHomepage(mediaId, session.user.id);
  await revalidateHomepage(locale);
}

export async function detachVideoAction(locale: Locale, mediaId: string) {
  await requirePermission(AdminPermission.CONTENT_MEDIA, locale);
  await detachVideoFromHomepage(mediaId);
  await revalidateHomepage(locale);
}
