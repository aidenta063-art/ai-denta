import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { getPermissionSet } from "@/lib/authz";
import type { AdminPermission } from "@/generated/prisma/enums";

const SECTIONS = [
  {
    href: "/dashboard/content/hero",
    title: "Homepage Hero",
    description:
      "Eyebrow, title, and subtitle shown at the top of the homepage.",
    permission: "CONTENT_HERO",
  },
  {
    href: "/dashboard/content/pricing",
    title: "Pricing",
    description:
      "Names, descriptions, price, and duration for the free and paid consultations.",
    permission: "CONTENT_PRICING",
  },
  {
    href: "/dashboard/content/services",
    title: "Services",
    description: "The services list shown on the homepage.",
    permission: "CONTENT_SERVICES",
  },
  {
    href: "/dashboard/content/comparison",
    title: "Free vs. Paid Comparison",
    description:
      "The rows in the homepage table comparing the free and paid consultation.",
    permission: "CONTENT_COMPARISON",
  },
  {
    href: "/dashboard/content/customer-reviews",
    title: "Customer Reviews",
    description:
      "Upload result screenshots (leads, bookings, WhatsApp threads) shown in a gallery on the homepage below the ebook section.",
    permission: "CONTENT_CUSTOMER_REVIEWS",
  },
  {
    href: "/dashboard/content/home-cta",
    title: "Homepage Final CTA",
    description:
      "The purple \"Ready to grow your clinic?\" banner near the bottom of the homepage.",
    permission: "CONTENT_HOME_CTA",
  },
  {
    href: "/dashboard/content/doctor-testimonial-video",
    title: "Doctor Testimonials Video",
    description:
      "A video of doctors talking about their experience — shown on the homepage once uploaded.",
    permission: "CONTENT_DOCTOR_TESTIMONIAL_VIDEO",
  },
  {
    href: "/dashboard/content/why-us",
    title: "Why Choose Us",
    description:
      "The \"What sets us apart\" section on the homepage — eyebrow, title, subtitle, and its 3 cards.",
    permission: "CONTENT_WHY_US",
  },
  {
    href: "/dashboard/content/booking-paid-thankyou",
    title: "Paid Booking Thank-You Page",
    description:
      "The title, description, and free-gift card shown after a paid consultation is booked.",
    permission: "CONTENT_BOOKING_PAID_THANKYOU",
  },
  {
    href: "/dashboard/content/ebook-pricing",
    title: "Ebook Pricing",
    description: "The price customers actually pay for the Patient Flow ebook.",
    permission: "CONTENT_EBOOK_PRICING",
  },
  {
    href: "/dashboard/content/media",
    title: "Media Library",
    description: "Upload and manage images and videos.",
    permission: "CONTENT_MEDIA",
  },
  {
    href: "/dashboard/content/free-booking-intro",
    title: "Free Booking Intro Video",
    description: "The video shown before the free-consultation form.",
    permission: "CONTENT_FREE_BOOKING_INTRO",
  },
  {
    href: "/dashboard/content/free-pdf",
    title: "Free Guide (PDF)",
    description: "The downloadable PDF linked from the site menu.",
    permission: "CONTENT_FREE_PDF",
  },
  {
    href: "/dashboard/content/free-pdf-access",
    title: "Free Guide Access Screen",
    description:
      "The \"Preparing your files...\" wait time and optional video shown after someone fills in the Free Guide form.",
    permission: "CONTENT_FREE_PDF_ACCESS",
  },
  {
    href: "/dashboard/content/intake-form/free",
    title: "Free Booking Form Questions",
    description:
      "The steps and questions in the free consultation's qualification form.",
    permission: "CONTENT_INTAKE_FORM_FREE",
  },
  {
    href: "/dashboard/content/intake-form/paid",
    title: "Paid Booking Form Questions",
    description:
      "The steps and questions in the paid consultation's qualification form.",
    permission: "CONTENT_INTAKE_FORM_PAID",
  },
  {
    href: "/dashboard/content/faq-chat",
    title: "FAQ Chat Widget",
    description:
      "The quick questions and answers shown in the chat bubble on every page.",
    permission: "CONTENT_FAQ_CHAT",
  },
] as const satisfies readonly {
  href: string;
  title: string;
  description: string;
  permission: AdminPermission;
}[];

export default async function ContentPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  // The layout above already guarantees a session exists by this point
  // (requireRole redirects otherwise) — fail closed regardless, rather
  // than assuming full access if that were ever somehow not true.
  const session = await auth();
  const permissions = session
    ? await getPermissionSet(session)
    : new Set<AdminPermission>();
  const visibleSections = SECTIONS.filter(
    (section) =>
      permissions === "all" || permissions.has(section.permission),
  );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-lg font-semibold text-foreground">Site Content</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {visibleSections.map((section) => (
          <Link key={section.href} href={section.href} locale={locale}>
            <Card className="h-full transition-all hover:-translate-y-0.5 hover:shadow-md">
              <CardHeader>
                <CardTitle className="text-base">{section.title}</CardTitle>
                <CardDescription>{section.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
