import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { requirePermission } from "@/lib/authz";
import { AdminPermission } from "@/generated/prisma/enums";
import { listFreePdfLeads } from "@/services/free-pdf/free-pdf-lead.service";
import { deleteFreePdfLeadAction } from "@/actions/dashboard/free-pdf-leads/delete-lead";
import { Button } from "@/components/ui/button";
import { APP_TIME_ZONE } from "@/lib/timezone";

export default async function FreePdfLeadsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  await requirePermission(AdminPermission.FREE_PDF_LEADS, locale);

  const leads = await listFreePdfLeads();
  const removeAction = deleteFreePdfLeadAction.bind(null, locale);
  const exportHref = `/api/dashboard/free-pdf-leads/export`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">
          Free Guide Leads
        </h1>
        <Button
          variant="outline"
          size="sm"
          render={<a href={exportHref} />}
        >
          Export CSV
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Everyone who filled in the contact form on the Free Guide page to
        download the free PDF(s) — kept separate from site users and
        bookings so you know exactly who came in through this page.
      </p>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-secondary-foreground">
            <tr>
              <th className="px-4 py-2 text-start">Name</th>
              <th className="px-4 py-2 text-start">Email</th>
              <th className="px-4 py-2 text-start">Phone</th>
              <th className="px-4 py-2 text-start">Date</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {leads.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-muted-foreground" colSpan={5}>
                  No one has filled in the Free Guide form yet.
                </td>
              </tr>
            )}
            {leads.map((lead) => (
              <tr
                key={lead.id}
                className="border-t border-border transition-colors hover:bg-muted/40"
              >
                <td className="px-4 py-2 font-medium text-card-foreground">
                  {lead.name}
                </td>
                <td className="px-4 py-2 text-card-foreground">
                  {lead.email}
                </td>
                <td className="px-4 py-2 text-card-foreground">
                  {lead.phone}
                </td>
                <td className="px-4 py-2 text-muted-foreground">
                  {new Intl.DateTimeFormat("en-US", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: APP_TIME_ZONE,
                  }).format(lead.createdAt)}
                </td>
                <td className="px-4 py-2 text-end">
                  <form action={removeAction.bind(null, lead.id)}>
                    <Button size="sm" variant="destructive" type="submit">
                      Delete
                    </Button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
