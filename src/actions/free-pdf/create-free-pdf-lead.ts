"use server";

import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import {
  createFreePdfLead,
  FREE_PDF_LEAD_COOKIE,
  FREE_PDF_LEAD_COOKIE_MAX_AGE,
} from "@/services/free-pdf/free-pdf-lead.service";
import { freePdfLeadSchema } from "@/lib/validation/free-pdf-lead.schema";
import { checkActionRateLimit } from "@/lib/rate-limit";

export type FreePdfLeadState = {
  error?: "invalidInput" | "rateLimited";
};

export async function createFreePdfLeadAction(
  locale: Locale,
  _prevState: FreePdfLeadState,
  formData: FormData,
): Promise<FreePdfLeadState> {
  const { allowed } = await checkActionRateLimit("create-free-pdf-lead", {
    limit: 5,
    windowMs: 60 * 60_000,
  });
  if (!allowed) {
    return { error: "rateLimited" };
  }

  const parsed = freePdfLeadSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
  });

  if (!parsed.success) {
    return { error: "invalidInput" };
  }

  const lead = await createFreePdfLead(parsed.data);

  const cookieStore = await cookies();
  cookieStore.set(FREE_PDF_LEAD_COOKIE, lead.id, {
    maxAge: FREE_PDF_LEAD_COOKIE_MAX_AGE,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  redirect({ href: `/free-pdf/access/${lead.id}`, locale });

  return {};
}
