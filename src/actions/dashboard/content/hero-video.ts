"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requirePermission } from "@/lib/authz";
import { AdminPermission } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import { setHeroVideo, clearHeroVideo, CMS_TAGS } from "@/services/content/cms.service";

async function revalidateHomepage(locale: Locale) {
  updateTag(CMS_TAGS.heroVideo);
  revalidatePath("/ar");
  revalidatePath("/en");
  revalidatePath(`/${locale}/dashboard/content/hero`);
}

export async function setHeroVideoAction(locale: Locale, mediaId: string) {
  const session = await requirePermission(AdminPermission.CONTENT_HERO, locale);
  await setHeroVideo(mediaId, session.user.id);
  await revalidateHomepage(locale);
}

export async function clearHeroVideoAction(locale: Locale) {
  await requirePermission(AdminPermission.CONTENT_HERO, locale);
  await clearHeroVideo();
  await revalidateHomepage(locale);
}
