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
} from "@/services/content/cms.service";
import { getFreePdfLead } from "@/services/free-pdf/free-pdf-lead.service";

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

  const t = await getTranslations("FreePdf");
  const [pdfs, video, durationSeconds] = await Promise.all([
    getFreePdfs(),
    getFreePdfAccessVideo(),
    getFreePdfAccessDuration(),
  ]);

  return (
    <PurpleGlowSection className="flex items-center justify-center py-24 sm:py-28">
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
            bookPaidCta: t("access.bookPaidCta"),
          }}
        />
      </BrandedCard>
    </PurpleGlowSection>
  );
}
