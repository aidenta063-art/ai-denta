import { hasLocale } from "next-intl";
import { notFound, redirect as redirectToUrl } from "next/navigation";
import { cookies } from "next/headers";
import { routing } from "@/i18n/routing";
import { redirect } from "@/i18n/navigation";
import { getFreePdfs } from "@/services/content/cms.service";
import {
  getFreePdfLead,
  FREE_PDF_LEAD_COOKIE,
} from "@/services/free-pdf/free-pdf-lead.service";

export default async function FreePdfDownloadPage({
  params,
}: {
  params: Promise<{ locale: string; mediaId: string }>;
}) {
  const { locale, mediaId } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const cookieStore = await cookies();
  const leadId = cookieStore.get(FREE_PDF_LEAD_COOKIE)?.value;
  const lead = leadId ? await getFreePdfLead(leadId) : null;
  if (!lead) {
    redirect({ href: "/free-pdf", locale });
    return null;
  }

  const pdfs = await getFreePdfs();
  const pdf = pdfs.find((p) => p.id === mediaId);
  if (!pdf) notFound();

  redirectToUrl(pdf.url);
}
