"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requirePermission } from "@/lib/authz";
import { AdminPermission } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import { saveHeroContent, CMS_TAGS } from "@/services/content/cms.service";
import { heroFormSchema } from "@/lib/validation/cms.schema";

export type HeroActionState = {
  error?: "invalidInput";
  success?: boolean;
};

export async function saveHeroAction(
  locale: Locale,
  _prevState: HeroActionState,
  formData: FormData,
): Promise<HeroActionState> {
  const session = await requirePermission(AdminPermission.CONTENT_HERO, locale);

  const parsed = heroFormSchema.safeParse({
    eyebrowEn: formData.get("eyebrowEn"),
    titleEn: formData.get("titleEn"),
    subtitleEn: formData.get("subtitleEn"),
    eyebrowAr: formData.get("eyebrowAr"),
    titleAr: formData.get("titleAr"),
    subtitleAr: formData.get("subtitleAr"),
  });

  if (!parsed.success) {
    return { error: "invalidInput" };
  }

  await saveHeroContent(parsed.data, session.user.id);
  updateTag(CMS_TAGS.heroContent);
  revalidatePath("/ar");
  revalidatePath("/en");
  revalidatePath(`/${locale}/dashboard/content/hero`);
  return { success: true };
}
