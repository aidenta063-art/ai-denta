import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { PurpleGlowSection } from "@/components/marketing/purple-glow-section";
import { BrandedCard } from "@/components/marketing/branded-card";
import { FreePdfAccessGate } from "@/components/free-pdf/free-pdf-access-gate";
import {
  getFreePdfs,
  getFreePdfAccessVideo,
  getFreePdfAccessDuration,
  listConsultationTypes,
} from "@/services/content/cms.service";
import {
  getFreePdfLead,
  claimFreePdfLeadEvent,
} from "@/services/free-pdf/free-pdf-lead.service";
import { localized } from "@/lib/i18n-content";
import { ConsultationKind } from "@/generated/prisma/enums";
import { TrackMetaEvent } from "@/components/marketing/track-meta-event";

export default async function FreePdfAccessPage({
  params,
}: {
  params: Promise<{ locale: string; leadId: string }>;
}) {
  const { locale, leadId } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const lead = await getFreePdfLead(leadId);
  if (!lead) notFound();

  // Only the visit that actually claims this flips to true — refreshing,
  // reopening the link, or going back to this page afterwards must not
  // count as another lead in Ads Manager.
  const shouldFirePixelEvent = await claimFreePdfLeadEvent(leadId);

  const t = await getTranslations("FreePdf");
  const [pdfs, video, durationSeconds, consultationTypes] = await Promise.all([
    getFreePdfs(),
    getFreePdfAccessVideo(),
    getFreePdfAccessDuration(),
    listConsultationTypes(),
  ]);

  // Same source the homepage's paid-consultation button uses, so this
  // button always says exactly the same thing, even if an admin renames
  // it later from Dashboard > Content > Pricing.
  const paidType =
    consultationTypes.find((c) => c.kind === ConsultationKind.PAID) ?? null;
  const paidName = paidType
    ? localized(locale, paidType.nameEn, paidType.nameAr)
    : locale === "ar"
      ? "استشارة مدفوعة"
      : "Paid Consultation";

  return (
    <PurpleGlowSection className="flex items-center justify-center py-24 sm:py-28">
      {shouldFirePixelEvent && (
        <TrackMetaEvent event="pdflead" params={{ content_name: "free_pdf" }} custom />
      )}
      <BrandedCard title={t("title")} className="max-w-xl">
        <FreePdfAccessGate
          locale={locale}
          durationSeconds={durationSeconds}
          videoUrl={video?.url ?? null}
          pdfs={pdfs.map((pdf) => ({ id: pdf.id, fileName: pdf.fileName }))}
          labels={{
            preparing: t("access.preparing"),
            preparingDescription: t("access.preparingDescription"),
            downloadCta: t("downloadCta"),
            guideLabel: t("access.guideLabel"),
            bookPaidCta: paidName,
          }}
        />
      </BrandedCard>
    </PurpleGlowSection>
  );
}
