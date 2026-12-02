"use server";

import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import {
  createFreePdfLead,
  findOrCreateUserForFreePdfLead,
  createAutoLoginToken,
  FREE_PDF_LEAD_COOKIE,
  FREE_PDF_LEAD_COOKIE_MAX_AGE,
} from "@/services/free-pdf/free-pdf-lead.service";
import { freePdfLeadSchema } from "@/lib/validation/free-pdf-lead.schema";
import { checkActionRateLimit } from "@/lib/rate-limit";
import { signIn } from "@/lib/auth";
import { logger } from "@/lib/logger";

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

  const { user, created } = await findOrCreateUserForFreePdfLead(parsed.data);
  const lead = await createFreePdfLead({ ...parsed.data, userId: user.id });

  // Only a brand-new account is safe to auto-login — see
  // findOrCreateUserForFreePdfLead's doc comment. For an email that
  // already had an account, this form never logs anyone in; the
  // cookie below still unlocks the downloads for them either way.
  if (created) {
    try {
      const token = await createAutoLoginToken(user.email);
      await signIn("free-pdf-auto-login", {
        email: user.email,
        token,
        redirect: false,
      });
    } catch (err) {
      logger.error(
        { err },
        "Free-guide auto-login failed; continuing with cookie-only access",
      );
    }
  }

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
