import crypto from "node:crypto";
import { unstable_cache as nextCache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { CmsSectionType, ConsultationKind } from "@/generated/prisma/enums";
import type {
  HeroFormInput,
  HomeCtaFormInput,
  PricingFormInput,
  ServiceFormInput,
  ComparisonRowFormInput,
  ComparisonHeaderFormInput,
  BookingPaidThankYouFormInput,
  WhyUsFormInput,
  TeamSectionFormInput,
  DoctorTestimonialsFormInput,
  FreePdfAccessFormInput,
} from "@/lib/validation/cms.schema";

const HERO_SLUG = "home-hero";
const COMPARISON_HEADER_SLUG = "comparison-header";
const BOOKING_PAID_THANKYOU_SLUG = "booking-paid-thankyou";
const HOME_CTA_SLUG = "home-cta";
const DOCTOR_TESTIMONIAL_VIDEO_SLUG = "doctor-testimonial-video";
const WHY_US_SLUG = "why-us";
const TEAM_SECTION_SLUG = "our-team";
const FREE_PDF_ACCESS_SLUG = "free-pdf-access";
export const DEFAULT_FREE_PDF_REVEAL_SECONDS = 30;

// This CMS content changes rarely (admin-edited) but is read on every
// marketing page load. unstable_cache keeps it out of Postgres across
// requests for CACHE_SECONDS at a time; every admin action that touches
// a tag below calls revalidateTag(...) so edits still show up
// immediately instead of waiting out the window.
const CACHE_SECONDS = 60;
export const CMS_TAGS = {
  heroContent: "cms:hero-content",
  heroVideo: "cms:hero-video",
  homeVideos: "cms:home-videos",
  services: "cms:services",
  comparisonRows: "cms:comparison-rows",
  comparisonHeader: "cms:comparison-header",
  freeBookingIntro: "cms:free-booking-intro",
  freePdf: "cms:free-pdf",
  bookingPaidThankYou: "cms:booking-paid-thankyou",
  reviewImages: "cms:review-images",
  homeCta: "cms:home-cta",
  doctorTestimonialVideo: "cms:doctor-testimonial-video",
  whyUs: "cms:why-us",
  teamSection: "cms:team-section",
  freePdfAccess: "cms:free-pdf-access",
} as const;

export const getHeroContent = nextCache(
  async () => prisma.cmsSection.findUnique({ where: { slug: HERO_SLUG } }),
  ["cms-hero-content"],
  { tags: [CMS_TAGS.heroContent], revalidate: CACHE_SECONDS },
);

export async function saveHeroContent(input: HeroFormInput, updatedById: string) {
  const contentEn = {
    eyebrow: input.eyebrowEn,
    title: input.titleEn,
    subtitle: input.subtitleEn,
  };
  const contentAr = {
    eyebrow: input.eyebrowAr,
    title: input.titleAr,
    subtitle: input.subtitleAr,
  };

  await prisma.cmsSection.upsert({
    where: { slug: HERO_SLUG },
    update: { contentEn, contentAr, updatedById },
    create: {
      slug: HERO_SLUG,
      type: CmsSectionType.HERO,
      contentEn,
      contentAr,
      updatedById,
    },
  });
}

export const getHeroVideo = nextCache(
  async () => {
    const section = await prisma.cmsSection.findUnique({
      where: { slug: HERO_SLUG },
      include: {
        media: { include: { media: true }, orderBy: { sortOrder: "asc" }, take: 1 },
      },
    });
    return section?.media[0]?.media ?? null;
  },
  ["cms-hero-video"],
  { tags: [CMS_TAGS.heroVideo], revalidate: CACHE_SECONDS },
);

async function ensureHeroSection(updatedById: string) {
  return prisma.cmsSection.upsert({
    where: { slug: HERO_SLUG },
    update: {},
    create: {
      slug: HERO_SLUG,
      type: CmsSectionType.HERO,
      contentEn: {},
      contentAr: {},
      updatedById,
    },
  });
}

export async function setHeroVideo(mediaId: string, updatedById: string) {
  const section = await ensureHeroSection(updatedById);
  await prisma.cmsSectionMedia.deleteMany({ where: { cmsSectionId: section.id } });
  await prisma.cmsSectionMedia.create({
    data: { cmsSectionId: section.id, mediaId, sortOrder: 0 },
  });
}

export async function clearHeroVideo() {
  const section = await prisma.cmsSection.findUnique({ where: { slug: HERO_SLUG } });
  if (!section) return;
  await prisma.cmsSectionMedia.deleteMany({ where: { cmsSectionId: section.id } });
}

export async function listConsultationTypes() {
  return prisma.consultationType.findMany({ orderBy: { kind: "asc" } });
}

/** The paid consultation must always stay bookable — only the free one can
 * ever be hidden — so this is forced true for PAID regardless of what the
 * form submitted, as a backend guarantee independent of the dashboard UI. */
export async function updateConsultationTypePricing(
  kind: ConsultationKind,
  input: PricingFormInput,
) {
  await prisma.consultationType.update({
    where: { kind },
    data: {
      nameEn: input.nameEn,
      nameAr: input.nameAr,
      descriptionEn: input.descriptionEn || null,
      descriptionAr: input.descriptionAr || null,
      priceCents:
        kind === ConsultationKind.PAID
          ? Math.round((input.priceEgp ?? 0) * 100)
          : null,
      durationMinutes: input.durationMinutes,
      discountEnabled: kind === ConsultationKind.PAID && input.discountEnabled,
      discountType: input.discountType,
      discountValue:
        kind === ConsultationKind.PAID
          ? input.discountType === "FIXED"
            ? Math.round(input.discountValue * 100)
            : Math.round(input.discountValue)
          : 0,
      isActive: kind === ConsultationKind.PAID ? true : input.isActive,
    },
  });
}

/** Whether the free consultation option should be shown/bookable anywhere
 * on the site. Defaults to true if the row is somehow missing. */
export async function isFreeConsultationActive() {
  const freeType = await prisma.consultationType.findUnique({
    where: { kind: ConsultationKind.FREE },
    select: { isActive: true },
  });
  return freeType?.isActive ?? true;
}

export const listServices = nextCache(
  async () => prisma.service.findMany({ orderBy: { sortOrder: "asc" } }),
  ["cms-services"],
  { tags: [CMS_TAGS.services], revalidate: CACHE_SECONDS },
);

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || crypto.randomUUID().slice(0, 8)
  );
}

export async function createService(input: ServiceFormInput) {
  const baseSlug = slugify(input.nameEn);
  let slug = baseSlug;
  let attempt = 1;
  while (await prisma.service.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${attempt++}`;
  }

  return prisma.service.create({
    data: {
      slug,
      nameEn: input.nameEn,
      nameAr: input.nameAr,
      descriptionEn: input.descriptionEn || null,
      descriptionAr: input.descriptionAr || null,
      sortOrder: input.sortOrder,
    },
  });
}

export async function updateService(id: string, input: ServiceFormInput) {
  await prisma.service.update({
    where: { id },
    data: {
      nameEn: input.nameEn,
      nameAr: input.nameAr,
      descriptionEn: input.descriptionEn || null,
      descriptionAr: input.descriptionAr || null,
      sortOrder: input.sortOrder,
    },
  });
}

export async function deleteService(id: string) {
  await prisma.service.delete({ where: { id } });
}

export const getComparisonHeaderContent = nextCache(
  async () =>
    prisma.cmsSection.findUnique({ where: { slug: COMPARISON_HEADER_SLUG } }),
  ["cms-comparison-header"],
  { tags: [CMS_TAGS.comparisonHeader], revalidate: CACHE_SECONDS },
);

export async function saveComparisonHeaderContent(
  input: ComparisonHeaderFormInput,
  updatedById: string,
) {
  const contentEn = {
    eyebrow: input.eyebrowEn,
    title: input.titleEn,
    subtitle: input.subtitleEn,
    featureLabel: input.featureLabelEn,
    freeName: input.freeNameEn,
    paidName: input.paidNameEn,
    mostPopular: input.mostPopularEn,
  };
  const contentAr = {
    eyebrow: input.eyebrowAr,
    title: input.titleAr,
    subtitle: input.subtitleAr,
    featureLabel: input.featureLabelAr,
    freeName: input.freeNameAr,
    paidName: input.paidNameAr,
    mostPopular: input.mostPopularAr,
  };

  await prisma.cmsSection.upsert({
    where: { slug: COMPARISON_HEADER_SLUG },
    update: { contentEn, contentAr, isActive: input.isActive, updatedById },
    create: {
      slug: COMPARISON_HEADER_SLUG,
      type: CmsSectionType.CUSTOM,
      contentEn,
      contentAr,
      isActive: input.isActive,
      updatedById,
    },
  });
}

export const listComparisonRows = nextCache(
  async () => prisma.comparisonRow.findMany({ orderBy: { sortOrder: "asc" } }),
  ["cms-comparison-rows"],
  { tags: [CMS_TAGS.comparisonRows], revalidate: CACHE_SECONDS },
);

export async function createComparisonRow(input: ComparisonRowFormInput) {
  return prisma.comparisonRow.create({ data: input });
}

export async function updateComparisonRow(
  id: string,
  input: ComparisonRowFormInput,
) {
  await prisma.comparisonRow.update({ where: { id }, data: input });
}

export async function deleteComparisonRow(id: string) {
  await prisma.comparisonRow.delete({ where: { id } });
}

const HOME_VIDEOS_SLUG = "home-videos";

export const getHomeVideoMedia = nextCache(
  async () => {
    const section = await prisma.cmsSection.findUnique({
      where: { slug: HOME_VIDEOS_SLUG },
      include: { media: { include: { media: true }, orderBy: { sortOrder: "asc" } } },
    });
    return section?.media.map((join) => join.media) ?? [];
  },
  ["cms-home-videos"],
  { tags: [CMS_TAGS.homeVideos], revalidate: CACHE_SECONDS },
);

export async function getHomeVideoMediaIds() {
  const media = await getHomeVideoMedia();
  return new Set(media.map((m) => m.id));
}

async function ensureHomeVideosSection(updatedById: string) {
  return prisma.cmsSection.upsert({
    where: { slug: HOME_VIDEOS_SLUG },
    update: {},
    create: {
      slug: HOME_VIDEOS_SLUG,
      type: CmsSectionType.GALLERY,
      contentEn: {},
      contentAr: {},
      updatedById,
    },
  });
}

export async function attachVideoToHomepage(mediaId: string, updatedById: string) {
  const section = await ensureHomeVideosSection(updatedById);
  const existing = await prisma.cmsSectionMedia.findUnique({
    where: { cmsSectionId_mediaId: { cmsSectionId: section.id, mediaId } },
  });
  if (existing) return;

  const count = await prisma.cmsSectionMedia.count({
    where: { cmsSectionId: section.id },
  });
  await prisma.cmsSectionMedia.create({
    data: { cmsSectionId: section.id, mediaId, sortOrder: count },
  });
}

export async function detachVideoFromHomepage(mediaId: string) {
  const section = await prisma.cmsSection.findUnique({
    where: { slug: HOME_VIDEOS_SLUG },
  });
  if (!section) return;

  await prisma.cmsSectionMedia.deleteMany({
    where: { cmsSectionId: section.id, mediaId },
  });
}

const FREE_BOOKING_INTRO_SLUG = "free-booking-intro";

export const getFreeBookingIntroVideo = nextCache(
  async () => {
    const section = await prisma.cmsSection.findUnique({
      where: { slug: FREE_BOOKING_INTRO_SLUG },
      include: {
        media: { include: { media: true }, orderBy: { sortOrder: "asc" }, take: 1 },
      },
    });
    return section?.media[0]?.media ?? null;
  },
  ["cms-free-booking-intro"],
  { tags: [CMS_TAGS.freeBookingIntro], revalidate: CACHE_SECONDS },
);

async function ensureFreeBookingIntroSection(updatedById: string) {
  return prisma.cmsSection.upsert({
    where: { slug: FREE_BOOKING_INTRO_SLUG },
    update: {},
    create: {
      slug: FREE_BOOKING_INTRO_SLUG,
      type: CmsSectionType.CUSTOM,
      contentEn: {},
      contentAr: {},
      updatedById,
    },
  });
}

export async function setFreeBookingIntroVideo(mediaId: string, updatedById: string) {
  const section = await ensureFreeBookingIntroSection(updatedById);
  await prisma.cmsSectionMedia.deleteMany({ where: { cmsSectionId: section.id } });
  await prisma.cmsSectionMedia.create({
    data: { cmsSectionId: section.id, mediaId, sortOrder: 0 },
  });
}

export async function clearFreeBookingIntroVideo() {
  const section = await prisma.cmsSection.findUnique({
    where: { slug: FREE_BOOKING_INTRO_SLUG },
  });
  if (!section) return;
  await prisma.cmsSectionMedia.deleteMany({ where: { cmsSectionId: section.id } });
}

const FREE_PDF_SLUG = "free-pdf";
export const MAX_FREE_PDFS = 5;

export const getFreePdfs = nextCache(
  async () => {
    const section = await prisma.cmsSection.findUnique({
      where: { slug: FREE_PDF_SLUG },
      include: {
        media: { include: { media: true }, orderBy: { sortOrder: "asc" } },
      },
    });
    return section?.media.map((join) => join.media) ?? [];
  },
  ["cms-free-pdf"],
  { tags: [CMS_TAGS.freePdf], revalidate: CACHE_SECONDS },
);

async function ensureFreePdfSection(updatedById: string) {
  return prisma.cmsSection.upsert({
    where: { slug: FREE_PDF_SLUG },
    update: {},
    create: {
      slug: FREE_PDF_SLUG,
      type: CmsSectionType.CUSTOM,
      contentEn: {},
      contentAr: {},
      updatedById,
    },
  });
}

export async function addFreePdf(mediaId: string, updatedById: string) {
  const section = await ensureFreePdfSection(updatedById);
  const existing = await prisma.cmsSectionMedia.findUnique({
    where: { cmsSectionId_mediaId: { cmsSectionId: section.id, mediaId } },
  });
  if (existing) return;

  const count = await prisma.cmsSectionMedia.count({
    where: { cmsSectionId: section.id },
  });
  if (count >= MAX_FREE_PDFS) {
    throw new Error(`You can only have up to ${MAX_FREE_PDFS} PDFs.`);
  }
  await prisma.cmsSectionMedia.create({
    data: { cmsSectionId: section.id, mediaId, sortOrder: count },
  });
}

export async function removeFreePdf(mediaId: string) {
  const section = await prisma.cmsSection.findUnique({ where: { slug: FREE_PDF_SLUG } });
  if (!section) return;
  await prisma.cmsSectionMedia.deleteMany({ where: { cmsSectionId: section.id, mediaId } });
}

export const getBookingPaidThankYouContent = nextCache(
  async () =>
    prisma.cmsSection.findUnique({ where: { slug: BOOKING_PAID_THANKYOU_SLUG } }),
  ["cms-booking-paid-thankyou"],
  { tags: [CMS_TAGS.bookingPaidThankYou], revalidate: CACHE_SECONDS },
);

export async function saveBookingPaidThankYouContent(
  input: BookingPaidThankYouFormInput,
  updatedById: string,
) {
  const contentEn = {
    pendingTitle: input.pendingTitleEn,
    pendingDescription: input.pendingDescriptionEn,
    confirmedTitle: input.confirmedTitleEn,
    confirmedDescription: input.confirmedDescriptionEn,
    consultationLabel: input.consultationLabelEn,
    dateLabel: input.dateLabelEn,
    priceLabel: input.priceLabelEn,
    backHome: input.backHomeEn,
    upsell: {
      badge: input.upsellBadgeEn,
      title: input.upsellTitleEn,
      description: input.upsellDescriptionEn,
      bonus: input.upsellBonusEn,
      cta: input.upsellCtaEn,
    },
  };
  const contentAr = {
    pendingTitle: input.pendingTitleAr,
    pendingDescription: input.pendingDescriptionAr,
    confirmedTitle: input.confirmedTitleAr,
    confirmedDescription: input.confirmedDescriptionAr,
    consultationLabel: input.consultationLabelAr,
    dateLabel: input.dateLabelAr,
    priceLabel: input.priceLabelAr,
    backHome: input.backHomeAr,
    upsell: {
      badge: input.upsellBadgeAr,
      title: input.upsellTitleAr,
      description: input.upsellDescriptionAr,
      bonus: input.upsellBonusAr,
      cta: input.upsellCtaAr,
    },
  };

  await prisma.cmsSection.upsert({
    where: { slug: BOOKING_PAID_THANKYOU_SLUG },
    update: { contentEn, contentAr, updatedById },
    create: {
      slug: BOOKING_PAID_THANKYOU_SLUG,
      type: CmsSectionType.CUSTOM,
      contentEn,
      contentAr,
      updatedById,
    },
  });
}

const REVIEW_IMAGES_SLUG = "review-images";

/** Admin-uploaded result screenshots (leads/bookings dashboards, WhatsApp
 * threads, campaign creatives, ...) shown as proof on the homepage — not
 * customer-submitted testimonials (see services/reviews for those). */
export const getReviewImages = nextCache(
  async () => {
    const section = await prisma.cmsSection.findUnique({
      where: { slug: REVIEW_IMAGES_SLUG },
      include: {
        media: { include: { media: true }, orderBy: { sortOrder: "asc" } },
      },
    });
    return section?.media.map((join) => join.media) ?? [];
  },
  ["cms-review-images"],
  { tags: [CMS_TAGS.reviewImages], revalidate: CACHE_SECONDS },
);

async function ensureReviewImagesSection(updatedById: string) {
  return prisma.cmsSection.upsert({
    where: { slug: REVIEW_IMAGES_SLUG },
    update: {},
    create: {
      slug: REVIEW_IMAGES_SLUG,
      type: CmsSectionType.GALLERY,
      contentEn: {},
      contentAr: {},
      updatedById,
    },
  });
}

export async function addReviewImage(mediaId: string, updatedById: string) {
  const section = await ensureReviewImagesSection(updatedById);
  const existing = await prisma.cmsSectionMedia.findUnique({
    where: { cmsSectionId_mediaId: { cmsSectionId: section.id, mediaId } },
  });
  if (existing) return;

  const count = await prisma.cmsSectionMedia.count({
    where: { cmsSectionId: section.id },
  });
  await prisma.cmsSectionMedia.create({
    data: { cmsSectionId: section.id, mediaId, sortOrder: count },
  });
}

export async function removeReviewImage(mediaId: string) {
  const section = await prisma.cmsSection.findUnique({
    where: { slug: REVIEW_IMAGES_SLUG },
  });
  if (!section) return;
  await prisma.cmsSectionMedia.deleteMany({
    where: { cmsSectionId: section.id, mediaId },
  });
}

export const getHomeCtaContent = nextCache(
  async () => prisma.cmsSection.findUnique({ where: { slug: HOME_CTA_SLUG } }),
  ["cms-home-cta"],
  { tags: [CMS_TAGS.homeCta], revalidate: CACHE_SECONDS },
);

export async function saveHomeCtaContent(input: HomeCtaFormInput, updatedById: string) {
  const contentEn = { title: input.titleEn, subtitle: input.subtitleEn };
  const contentAr = { title: input.titleAr, subtitle: input.subtitleAr };

  await prisma.cmsSection.upsert({
    where: { slug: HOME_CTA_SLUG },
    update: { contentEn, contentAr, isActive: input.isActive, updatedById },
    create: {
      slug: HOME_CTA_SLUG,
      type: CmsSectionType.CUSTOM,
      contentEn,
      contentAr,
      isActive: input.isActive,
      updatedById,
    },
  });
}

export const getWhyUsContent = nextCache(
  async () => prisma.cmsSection.findUnique({ where: { slug: WHY_US_SLUG } }),
  ["cms-why-us"],
  { tags: [CMS_TAGS.whyUs], revalidate: CACHE_SECONDS },
);

export async function saveWhyUsContent(input: WhyUsFormInput, updatedById: string) {
  const contentEn = {
    eyebrow: input.eyebrowEn,
    title: input.titleEn,
    subtitle: input.subtitleEn,
    items: [
      { title: input.item1TitleEn, description: input.item1DescriptionEn },
      { title: input.item2TitleEn, description: input.item2DescriptionEn },
      { title: input.item3TitleEn, description: input.item3DescriptionEn },
    ],
  };
  const contentAr = {
    eyebrow: input.eyebrowAr,
    title: input.titleAr,
    subtitle: input.subtitleAr,
    items: [
      { title: input.item1TitleAr, description: input.item1DescriptionAr },
      { title: input.item2TitleAr, description: input.item2DescriptionAr },
      { title: input.item3TitleAr, description: input.item3DescriptionAr },
    ],
  };

  await prisma.cmsSection.upsert({
    where: { slug: WHY_US_SLUG },
    update: { contentEn, contentAr, updatedById },
    create: {
      slug: WHY_US_SLUG,
      type: CmsSectionType.CUSTOM,
      contentEn,
      contentAr,
      updatedById,
    },
  });
}

/** Whole-section on/off + title/subtitle for the homepage "Meet the Team"
 * showcase. Each member's own photo lives on the TeamMember model. */
export const getTeamSectionContent = nextCache(
  async () => prisma.cmsSection.findUnique({ where: { slug: TEAM_SECTION_SLUG } }),
  ["cms-team-section"],
  { tags: [CMS_TAGS.teamSection], revalidate: CACHE_SECONDS },
);

export async function saveTeamSectionContent(input: TeamSectionFormInput, updatedById: string) {
  const contentEn = { title: input.titleEn, subtitle: input.subtitleEn };
  const contentAr = { title: input.titleAr, subtitle: input.subtitleAr };

  await prisma.cmsSection.upsert({
    where: { slug: TEAM_SECTION_SLUG },
    update: { contentEn, contentAr, isActive: input.isActive, updatedById },
    create: {
      slug: TEAM_SECTION_SLUG,
      type: CmsSectionType.CUSTOM,
      contentEn,
      contentAr,
      isActive: input.isActive,
      updatedById,
    },
  });
}

export const getDoctorTestimonialVideo = nextCache(
  async () => {
    const section = await prisma.cmsSection.findUnique({
      where: { slug: DOCTOR_TESTIMONIAL_VIDEO_SLUG },
      include: {
        media: { include: { media: true }, orderBy: { sortOrder: "asc" }, take: 1 },
      },
    });
    return section?.media[0]?.media ?? null;
  },
  ["cms-doctor-testimonial-video"],
  { tags: [CMS_TAGS.doctorTestimonialVideo], revalidate: CACHE_SECONDS },
);

async function ensureDoctorTestimonialVideoSection(updatedById: string) {
  return prisma.cmsSection.upsert({
    where: { slug: DOCTOR_TESTIMONIAL_VIDEO_SLUG },
    update: {},
    create: {
      slug: DOCTOR_TESTIMONIAL_VIDEO_SLUG,
      type: CmsSectionType.CUSTOM,
      contentEn: {},
      contentAr: {},
      updatedById,
    },
  });
}

export async function setDoctorTestimonialVideo(mediaId: string, updatedById: string) {
  const section = await ensureDoctorTestimonialVideoSection(updatedById);
  await prisma.cmsSectionMedia.deleteMany({ where: { cmsSectionId: section.id } });
  await prisma.cmsSectionMedia.create({
    data: { cmsSectionId: section.id, mediaId, sortOrder: 0 },
  });
}

export async function clearDoctorTestimonialVideo() {
  const section = await prisma.cmsSection.findUnique({
    where: { slug: DOCTOR_TESTIMONIAL_VIDEO_SLUG },
  });
  if (!section) return;
  await prisma.cmsSectionMedia.deleteMany({ where: { cmsSectionId: section.id } });
}

/** Eyebrow/title/subtitle for the same section — lives on the same
 * "doctor-testimonial-video" CmsSection row as the video itself, so one
 * admin page controls everything in the section. */
export const getDoctorTestimonialsContent = nextCache(
  async () => prisma.cmsSection.findUnique({ where: { slug: DOCTOR_TESTIMONIAL_VIDEO_SLUG } }),
  ["cms-doctor-testimonials-content"],
  { tags: [CMS_TAGS.doctorTestimonialVideo], revalidate: CACHE_SECONDS },
);

export async function saveDoctorTestimonialsContent(
  input: DoctorTestimonialsFormInput,
  updatedById: string,
) {
  const contentEn = {
    eyebrow: input.eyebrowEn,
    title: input.titleEn,
    subtitle: input.subtitleEn,
  };
  const contentAr = {
    eyebrow: input.eyebrowAr,
    title: input.titleAr,
    subtitle: input.subtitleAr,
  };

  await prisma.cmsSection.upsert({
    where: { slug: DOCTOR_TESTIMONIAL_VIDEO_SLUG },
    update: { contentEn, contentAr, updatedById },
    create: {
      slug: DOCTOR_TESTIMONIAL_VIDEO_SLUG,
      type: CmsSectionType.CUSTOM,
      contentEn,
      contentAr,
      updatedById,
    },
  });
}

/** The "preparing your files" screen shown right after someone submits
 * the free-guide contact form — an optional video plus a countdown
 * before the real download links appear. Both the video and the
 * duration live on this one "free-pdf-access" CmsSection row. */
export const getFreePdfAccessVideo = nextCache(
  async () => {
    const section = await prisma.cmsSection.findUnique({
      where: { slug: FREE_PDF_ACCESS_SLUG },
      include: {
        media: { include: { media: true }, orderBy: { sortOrder: "asc" }, take: 1 },
      },
    });
    return section?.media[0]?.media ?? null;
  },
  ["cms-free-pdf-access-video"],
  { tags: [CMS_TAGS.freePdfAccess], revalidate: CACHE_SECONDS },
);

async function ensureFreePdfAccessSection(updatedById: string) {
  return prisma.cmsSection.upsert({
    where: { slug: FREE_PDF_ACCESS_SLUG },
    update: {},
    create: {
      slug: FREE_PDF_ACCESS_SLUG,
      type: CmsSectionType.CUSTOM,
      contentEn: { revealSeconds: DEFAULT_FREE_PDF_REVEAL_SECONDS },
      contentAr: { revealSeconds: DEFAULT_FREE_PDF_REVEAL_SECONDS },
      updatedById,
    },
  });
}

export async function setFreePdfAccessVideo(mediaId: string, updatedById: string) {
  const section = await ensureFreePdfAccessSection(updatedById);
  await prisma.cmsSectionMedia.deleteMany({ where: { cmsSectionId: section.id } });
  await prisma.cmsSectionMedia.create({
    data: { cmsSectionId: section.id, mediaId, sortOrder: 0 },
  });
}

export async function clearFreePdfAccessVideo() {
  const section = await prisma.cmsSection.findUnique({
    where: { slug: FREE_PDF_ACCESS_SLUG },
  });
  if (!section) return;
  await prisma.cmsSectionMedia.deleteMany({ where: { cmsSectionId: section.id } });
}

export const getFreePdfAccessDuration = nextCache(
  async () => {
    const section = await prisma.cmsSection.findUnique({
      where: { slug: FREE_PDF_ACCESS_SLUG },
    });
    const content = section?.contentEn as { revealSeconds?: number } | undefined;
    return content?.revealSeconds ?? DEFAULT_FREE_PDF_REVEAL_SECONDS;
  },
  ["cms-free-pdf-access-duration"],
  { tags: [CMS_TAGS.freePdfAccess], revalidate: CACHE_SECONDS },
);

export async function saveFreePdfAccessDuration(
  input: FreePdfAccessFormInput,
  updatedById: string,
) {
  const content = { revealSeconds: input.revealSeconds };
  await prisma.cmsSection.upsert({
    where: { slug: FREE_PDF_ACCESS_SLUG },
    update: { contentEn: content, contentAr: content, updatedById },
    create: {
      slug: FREE_PDF_ACCESS_SLUG,
      type: CmsSectionType.CUSTOM,
      contentEn: content,
      contentAr: content,
      updatedById,
    },
  });
}
