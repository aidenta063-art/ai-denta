import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { Download, FileText } from "lucide-react";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { PurpleGlowSection } from "@/components/marketing/purple-glow-section";
import { Eyebrow } from "@/components/marketing/eyebrow";
import { getFreePdfs } from "@/services/content/cms.service";
import {
  getFreePdfLead,
  FREE_PDF_LEAD_COOKIE,
} from "@/services/free-pdf/free-pdf-lead.service";
import { FreePdfLeadForm } from "@/components/free-pdf/free-pdf-lead-form";
import { createFreePdfLeadAction } from "@/actions/free-pdf/create-free-pdf-lead";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "FreePdf" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function FreePdfPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations("FreePdf");
  const [pdfs, cookieStore] = await Promise.all([getFreePdfs(), cookies()]);

  const leadId = cookieStore.get(FREE_PDF_LEAD_COOKIE)?.value;
  const lead = leadId ? await getFreePdfLead(leadId) : null;

  return (
    <PurpleGlowSection className="px-4 py-24 sm:py-28">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="overflow-hidden rounded-3xl border border-white/60 bg-white/95 shadow-2xl shadow-black/30 backdrop-blur">
          <div
            className="h-1.5 w-full bg-gradient-to-r from-[#7E00C9] via-[#9a4fd6] to-[#B98AE8]"
            aria-hidden
          />
          <div className="flex flex-col gap-4 p-6 sm:p-10">
            <Eyebrow className="w-fit">{t("eyebrow")}</Eyebrow>
            <div className="flex flex-col gap-1.5">
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                {t("title")}
              </h1>
              <p className="text-lg text-muted-foreground">{t("subtitle")}</p>
            </div>

            {pdfs.length === 0 ? (
              <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-16 text-center">
                <FileText className="size-8 text-muted-foreground" />
                <p className="max-w-sm text-sm text-muted-foreground">
                  {t("comingSoon")}
                </p>
              </div>
            ) : lead ? (
              <div className="mt-4 flex flex-col gap-3">
                {pdfs.map((pdf, i) => (
                  <div
                    key={pdf.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-secondary/40 px-5 py-4"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground sm:text-base">
                      <FileText className="size-4 shrink-0" />
                      <span className="truncate">
                        {pdf.fileName ?? t("guideLabel", { index: i + 1 })}
                      </span>
                    </span>
                    <Link
                      href={`/free-pdf/download/${pdf.id}`}
                      locale={locale}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#7E00C9] px-4 text-sm font-medium text-white transition-colors hover:bg-[#7E00C9]/90"
                    >
                      <Download className="size-4" />
                      {t("downloadCta")}
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-2 max-w-md">
                <p className="mb-4 text-sm text-muted-foreground">
                  {t("formNotice")}
                </p>
                <FreePdfLeadForm action={createFreePdfLeadAction.bind(null, locale)} />
              </div>
            )}
          </div>
        </div>
      </div>
    </PurpleGlowSection>
  );
}
