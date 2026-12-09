"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/authz";
import { AdminPermission } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import { deleteFreePdfLead } from "@/services/free-pdf/free-pdf-lead.service";

export async function deleteFreePdfLeadAction(locale: Locale, leadId: string) {
  await requirePermission(AdminPermission.FREE_PDF_LEADS, locale);
  await deleteFreePdfLead(leadId);
  revalidatePath(`/${locale}/dashboard/free-pdf-leads`);
}
