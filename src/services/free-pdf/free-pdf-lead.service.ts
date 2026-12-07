import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { Role } from "@/generated/prisma/enums";
import type { FreePdfLeadInput } from "@/lib/validation/free-pdf-lead.schema";

/** Cookie holding the lead's id once they've filled the contact form —
 * this is what unlocks the download links, independent of the real
 * login session (so downloads keep working even if auto-login fails). */
export const FREE_PDF_LEAD_COOKIE = "free_pdf_lead";
export const FREE_PDF_LEAD_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const AUTO_LOGIN_TOKEN_TTL_MS = 10 * 60_000;

/** Submitting the form is treated as signing up: reuse an existing
 * account by email without touching its name/phone/role (in case it's
 * a staff account or already has different details on file), or create
 * a fresh CLIENT account otherwise.
 *
 * `created` tells the caller whether it's safe to auto-login: this form
 * never verifies that the submitter actually owns the email they typed,
 * so issuing a session for a pre-existing account — staff or otherwise —
 * would let anyone log in as them just by knowing their address. A
 * brand-new, just-created CLIENT account has nothing to take over, so
 * auto-login is only ever safe when `created` is true. */
export async function findOrCreateUserForFreePdfLead(
  input: FreePdfLeadInput,
): Promise<{ user: { id: string; email: string }; created: boolean }> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true, email: true },
  });
  if (existing) return { user: existing, created: false };

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      role: Role.CLIENT,
    },
    select: { id: true, email: true },
  });
  return { user, created: true };
}

/** A short-lived, single-use token (same VerificationToken table the
 * Auth.js adapter already uses for magic-link-style flows) that the
 * "free-pdf-auto-login" Credentials provider exchanges for a real
 * session — see src/lib/auth.ts. */
export async function createAutoLoginToken(email: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  await prisma.verificationToken.create({
    data: {
      identifier: email,
      token,
      expires: new Date(Date.now() + AUTO_LOGIN_TOKEN_TTL_MS),
    },
  });
  return token;
}

export async function createFreePdfLead(
  input: FreePdfLeadInput & { userId?: string },
) {
  return prisma.freePdfLead.create({ data: input });
}

export async function getFreePdfLead(id: string) {
  return prisma.freePdfLead.findUnique({ where: { id } });
}

/** Marks the "pdflead" pixel event as fired for this lead, but only if
 * it hasn't been already — the `WHERE pdfLeadEventFiredAt IS NULL`
 * makes this atomic, so two near-simultaneous page loads (or the same
 * visitor refreshing right as the first request lands) can't both win.
 * Returns true only for the single caller that actually claimed it;
 * the access page fires the pixel event only when this is true. */
export async function claimFreePdfLeadEvent(id: string): Promise<boolean> {
  const { count } = await prisma.freePdfLead.updateMany({
    where: { id, pdfLeadEventFiredAt: null },
    data: { pdfLeadEventFiredAt: new Date() },
  });
  return count === 1;
}

/** Admin listing, newest first — this is the "who came in through this
 * page" view, kept separate from Bookings/EbookOrders. */
export async function listFreePdfLeads() {
  return prisma.freePdfLead.findMany({ orderBy: { createdAt: "desc" } });
}

export async function deleteFreePdfLead(id: string) {
  await prisma.freePdfLead.delete({ where: { id } });
}

export async function freePdfLeadsToCsv() {
  const leads = await listFreePdfLeads();

  const header = ["name", "email", "phone", "createdAt"];
  const rows = leads.map((lead) => [
    lead.name,
    lead.email,
    lead.phone,
    lead.createdAt.toISOString(),
  ]);

  const escape = (value: string) => {
    // `name` is free text a visitor typed into a public form — a value
    // like `=HYPERLINK(...)` would run as a formula for whoever opens
    // this in Excel/Sheets. Prefixing with a quote neutralizes that
    // without changing how the cell displays.
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replaceAll('"', '""')}"`;
  };

  return [header, ...rows]
    .map((row) => row.map((cell) => escape(String(cell))).join(","))
    .join("\n");
}
