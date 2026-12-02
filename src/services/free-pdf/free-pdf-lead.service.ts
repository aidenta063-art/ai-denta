import { prisma } from "@/lib/prisma";
import type { FreePdfLeadInput } from "@/lib/validation/free-pdf-lead.schema";

/** Cookie holding the lead's id once they've filled the contact form —
 * this (not a login session) is what unlocks the download links. */
export const FREE_PDF_LEAD_COOKIE = "free_pdf_lead";
export const FREE_PDF_LEAD_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export async function createFreePdfLead(input: FreePdfLeadInput) {
  return prisma.freePdfLead.create({ data: input });
}

export async function getFreePdfLead(id: string) {
  return prisma.freePdfLead.findUnique({ where: { id } });
}

/** Admin listing, newest first — this is the "who came in through this
 * page" view, kept separate from Users/Bookings/EbookOrders. */
export async function listFreePdfLeads() {
  return prisma.freePdfLead.findMany({ orderBy: { createdAt: "desc" } });
}
