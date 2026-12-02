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

const SECTIONS = [
  {
    href: "/dashboard/content/hero",
    title: "Homepage Hero",
    description:
      "Eyebrow, title, and subtitle shown at the top of the homepage.",
  },
  {
    href: "/dashboard/content/pricing",
    title: "Pricing",
    description:
      "Names, descriptions, price, and duration for the free and paid consultations.",
  },
  {
    href: "/dashboard/content/services",
    title: "Services",
    description: "The services list shown on the homepage.",
  },
  {
    href: "/dashboard/content/comparison",
    title: "Free vs. Paid Comparison",
    description:
      "The rows in the homepage table comparing the free and paid consultation.",
  },
  {
    href: "/dashboard/content/customer-reviews",
    title: "Customer Reviews",
    description:
      "Upload result screenshots (leads, bookings, WhatsApp threads) shown in a gallery on the homepage below the ebook section.",
  },
  {
    href: "/dashboard/content/home-cta",
    title: "Homepage Final CTA",
    description:
      "The purple \"Ready to grow your clinic?\" banner near the bottom of the homepage.",
  },
  {
    href: "/dashboard/content/doctor-testimonial-video",
    title: "Doctor Testimonials Video",
    description:
      "A video of doctors talking about their experience — shown on the homepage once uploaded.",
  },
  {
    href: "/dashboard/content/why-us",
    title: "Why Choose Us",
    description:
      "The \"What sets us apart\" section on the homepage — eyebrow, title, subtitle, and its 3 cards.",
  },
  {
    href: "/dashboard/content/booking-paid-thankyou",
    title: "Paid Booking Thank-You Page",
    description:
      "The title, description, and free-gift card shown after a paid consultation is booked.",
  },
  {
    href: "/dashboard/content/ebook-pricing",
    title: "Ebook Pricing",
    description: "The price customers actually pay for the Patient Flow ebook.",
  },
  {
    href: "/dashboard/content/media",
    title: "Media Library",
    description: "Upload and manage images and videos.",
  },
  {
    href: "/dashboard/content/free-booking-intro",
    title: "Free Booking Intro Video",
    description: "The video shown before the free-consultation form.",
  },
  {
    href: "/dashboard/content/free-pdf",
    title: "Free Guide (PDF)",
    description: "The downloadable PDF linked from the site menu.",
  },
  {
    href: "/dashboard/content/free-pdf-access",
    title: "Free Guide Access Screen",
    description:
      "The \"Preparing your files...\" wait time and optional video shown after someone fills in the Free Guide form.",
  },
  {
    href: "/dashboard/content/intake-form/free",
    title: "Free Booking Form Questions",
    description:
      "The steps and questions in the free consultation's qualification form.",
  },
  {
    href: "/dashboard/content/intake-form/paid",
    title: "Paid Booking Form Questions",
    description:
      "The steps and questions in the paid consultation's qualification form.",
  },
  {
    href: "/dashboard/content/faq-chat",
    title: "FAQ Chat Widget",
    description:
      "The quick questions and answers shown in the chat bubble on every page.",
  },
] as const;

export default async function ContentPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-lg font-semibold text-foreground">Site Content</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {SECTIONS.map((section) => (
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
