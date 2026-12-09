import type { AdminPermission } from "@/generated/prisma/enums";

/** Human-readable labels for the "Other Admins" permission checklist —
 * grouped and worded the same as the sidebar / Content index so an
 * admin recognizes exactly which page each checkbox controls. */
export const PERMISSION_GROUPS: {
  label: string;
  items: { key: AdminPermission; label: string }[];
}[] = [
  {
    label: "Dashboard sections",
    items: [
      { key: "APPOINTMENTS", label: "Appointments" },
      { key: "MEETINGS", label: "Meetings" },
      { key: "REPORTS", label: "Reports" },
      { key: "USERS", label: "Users" },
      { key: "PAYMENTS", label: "Payments" },
      { key: "EBOOK_ORDERS", label: "Ebook Orders" },
      { key: "FREE_PDF_LEADS", label: "Free Guide Leads" },
      { key: "REVIEWS", label: "Reviews" },
      { key: "OUR_DOCTORS", label: "Our Doctors" },
      { key: "OUR_TEAM", label: "Our Team" },
      { key: "SETTINGS", label: "Settings" },
    ],
  },
  {
    label: "Content pages",
    items: [
      { key: "CONTENT_HERO", label: "Homepage Hero" },
      { key: "CONTENT_PRICING", label: "Pricing" },
      { key: "CONTENT_SERVICES", label: "Services" },
      { key: "CONTENT_COMPARISON", label: "Free vs. Paid Comparison" },
      { key: "CONTENT_CUSTOMER_REVIEWS", label: "Customer Reviews" },
      { key: "CONTENT_HOME_CTA", label: "Homepage Final CTA" },
      { key: "CONTENT_DOCTOR_TESTIMONIAL_VIDEO", label: "Doctor Testimonials Video" },
      { key: "CONTENT_WHY_US", label: "Why Choose Us" },
      { key: "CONTENT_BOOKING_PAID_THANKYOU", label: "Paid Booking Thank-You Page" },
      { key: "CONTENT_EBOOK_PRICING", label: "Ebook Pricing" },
      { key: "CONTENT_MEDIA", label: "Media Library" },
      { key: "CONTENT_FREE_BOOKING_INTRO", label: "Free Booking Intro Video" },
      { key: "CONTENT_FREE_PDF", label: "Free Guide (PDF)" },
      { key: "CONTENT_FREE_PDF_ACCESS", label: "Free Guide Access Screen" },
      { key: "CONTENT_INTAKE_FORM_FREE", label: "Free Booking Form Questions" },
      { key: "CONTENT_INTAKE_FORM_PAID", label: "Paid Booking Form Questions" },
      { key: "CONTENT_FAQ_CHAT", label: "FAQ Chat Widget" },
    ],
  },
];
