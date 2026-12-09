"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requirePermission } from "@/lib/authz";
import { AdminPermission } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import {
  setFreeBookingIntroVideo,
  clearFreeBookingIntroVideo,
  CMS_TAGS,
} from "@/services/content/cms.service";

async function revalidateFreeBookingPage(locale: Locale) {
  updateTag(CMS_TAGS.freeBookingIntro);
  revalidatePath("/ar/booking/free");
  revalidatePath("/en/booking/free");
  revalidatePath(`/${locale}/dashboard/content/free-booking-intro`);
}

export async function setFreeBookingIntroVideoAction(
  locale: Locale,
  mediaId: string,
) {
  const session = await requirePermission(AdminPermission.CONTENT_FREE_BOOKING_INTRO, locale);
  await setFreeBookingIntroVideo(mediaId, session.user.id);
  await revalidateFreeBookingPage(locale);
}

export async function clearFreeBookingIntroVideoAction(locale: Locale) {
  await requirePermission(AdminPermission.CONTENT_FREE_BOOKING_INTRO, locale);
  await clearFreeBookingIntroVideo();
  await revalidateFreeBookingPage(locale);
}
