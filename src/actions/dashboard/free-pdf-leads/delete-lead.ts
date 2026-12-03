"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/authz";
import { Role } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import { deleteFreePdfLead } from "@/services/free-pdf/free-pdf-lead.service";

export async function deleteFreePdfLeadAction(locale: Locale, leadId: string) {
  await requireRole([Role.ADMIN, Role.STAFF], locale);
  await deleteFreePdfLead(leadId);
  revalidatePath(`/${locale}/dashboard/free-pdf-leads`);
}
