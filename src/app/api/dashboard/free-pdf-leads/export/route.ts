import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/authz";
import { AdminPermission } from "@/generated/prisma/enums";
import { freePdfLeadsToCsv } from "@/services/free-pdf/free-pdf-lead.service";

export async function GET() {
  const session = await auth();

  if (!session?.user || !(await hasPermission(session, AdminPermission.FREE_PDF_LEADS))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const csv = await freePdfLeadsToCsv();

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="free-guide-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
