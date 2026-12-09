"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requirePermission } from "@/lib/authz";
import { AdminPermission } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import {
  addReviewImage,
  removeReviewImage,
  CMS_TAGS,
} from "@/services/content/cms.service";

async function revalidateReviewImages(locale: Locale) {
  updateTag(CMS_TAGS.reviewImages);
  revalidatePath("/ar");
  revalidatePath("/en");
  revalidatePath(`/${locale}/dashboard/content/customer-reviews`);
}

export async function addReviewImageAction(locale: Locale, mediaId: string) {
  const session = await requirePermission(AdminPermission.CONTENT_CUSTOMER_REVIEWS, locale);
  await addReviewImage(mediaId, session.user.id);
  await revalidateReviewImages(locale);
}

export async function removeReviewImageAction(locale: Locale, mediaId: string) {
  await requirePermission(AdminPermission.CONTENT_CUSTOMER_REVIEWS, locale);
  await removeReviewImage(mediaId);
  await revalidateReviewImages(locale);
}
