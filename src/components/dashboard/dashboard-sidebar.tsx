"use client";

import {
  LayoutDashboard,
  CalendarDays,
  Users,
  CreditCard,
  FileText,
  BarChart3,
  Settings,
  BookOpen,
  MessageSquareQuote,
  Stethoscope,
  ClipboardCheck,
  UsersRound,
  Download,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import { Link, usePathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { AdminPermission } from "@/generated/prisma/enums";

// `permission: null` means always reachable once past the dashboard's
// own role gate (Overview is just a summary; Content is an index of
// links, each filtered to what the user can actually open).
const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", Icon: LayoutDashboard, permission: null },
  { href: "/dashboard/appointments", label: "Appointments", Icon: CalendarDays, permission: "APPOINTMENTS" },
  { href: "/dashboard/meetings", label: "Meetings", Icon: ClipboardCheck, permission: "MEETINGS" },
  { href: "/dashboard/reports", label: "Reports", Icon: BarChart3, permission: "REPORTS" },
  { href: "/dashboard/users", label: "Users", Icon: Users, permission: "USERS" },
  { href: "/dashboard/payments", label: "Payments", Icon: CreditCard, permission: "PAYMENTS" },
  { href: "/dashboard/ebook-orders", label: "Ebook Orders", Icon: BookOpen, permission: "EBOOK_ORDERS" },
  { href: "/dashboard/free-pdf-leads", label: "Free Guide Leads", Icon: Download, permission: "FREE_PDF_LEADS" },
  { href: "/dashboard/reviews", label: "Reviews", Icon: MessageSquareQuote, permission: "REVIEWS" },
  { href: "/dashboard/doctors", label: "Our Doctors", Icon: Stethoscope, permission: "OUR_DOCTORS" },
  { href: "/dashboard/team", label: "Our Team", Icon: UsersRound, permission: "OUR_TEAM" },
  { href: "/dashboard/content", label: "Content", Icon: FileText, permission: null },
  { href: "/dashboard/settings", label: "Settings", Icon: Settings, permission: "SETTINGS" },
] as const satisfies readonly {
  href: string;
  label: string;
  Icon: typeof LayoutDashboard;
  permission: AdminPermission | null;
}[];

export function DashboardSidebar({
  locale,
  permissions,
  isAdmin,
}: {
  locale: Locale;
  permissions: "all" | AdminPermission[];
  isAdmin: boolean;
}) {
  const pathname = usePathname();

  const canSee = (permission: AdminPermission | null) =>
    permission === null || permissions === "all" || permissions.includes(permission);

  const visibleItems = NAV_ITEMS.filter((item) => canSee(item.permission));

  return (
    <aside className="dark hidden w-64 shrink-0 flex-col border-e border-sidebar-border bg-sidebar sm:flex print:hidden">
      <div className="flex h-16 items-center gap-2.5 border-b border-sidebar-border px-6">
        <Link href="/" locale={locale} className="flex items-center gap-2.5">
          <Image src="/logo-mark.png" alt="" width={140} height={140} className="size-7" />
          <span className="text-lg font-bold text-sidebar-foreground">
            Ai Denta
          </span>
        </Link>
      </div>
      <nav className="flex flex-col gap-1 p-3">
        {visibleItems.map(({ href, label, Icon }) => {
          const isActive =
            href === "/dashboard" ? pathname === href : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              locale={locale}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm shadow-black/20"
                  : "text-sidebar-foreground/65 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              }`}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          );
        })}

        {isAdmin && (
          <Link
            href="/dashboard/admin-access"
            locale={locale}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
              pathname.startsWith("/dashboard/admin-access")
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm shadow-black/20"
                : "text-sidebar-foreground/65 hover:bg-sidebar-accent hover:text-sidebar-foreground"
            }`}
          >
            <ShieldCheck className="size-4" />
            Other Admins
          </Link>
        )}
      </nav>
    </aside>
  );
}
