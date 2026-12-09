import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { requirePermission } from "@/lib/authz";
import { AdminPermission } from "@/generated/prisma/enums";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import {
  getFreePdfAccessVideo,
  getFreePdfAccessDuration,
} from "@/services/content/cms.service";
import { HeroVideoUploader } from "@/components/dashboard/hero-video-uploader";
import { FreePdfAccessDurationForm } from "@/components/dashboard/free-pdf-access-duration-form";
import {
  setFreePdfAccessVideoAction,
  clearFreePdfAccessVideoAction,
} from "@/actions/dashboard/content/free-pdf-access";

export default async function FreePdfAccessContentPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  await requirePermission(AdminPermission.CONTENT_FREE_PDF_ACCESS, locale);

  const [video, durationSeconds] = await Promise.all([
    getFreePdfAccessVideo(),
    getFreePdfAccessDuration(),
  ]);
  const setVideoAction = setFreePdfAccessVideoAction.bind(null, locale);
  const clearVideoAction = clearFreePdfAccessVideoAction.bind(null, locale);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">
          Free Guide Access Screen
        </h1>
        <Button
          variant="outline"
          size="sm"
          render={<Link href="/dashboard/content" locale={locale} />}
        >
          Back to content
        </Button>
      </div>
      <p className="max-w-2xl text-sm text-muted-foreground">
        After someone fills in their details on the Free Guide page, they
        see a &quot;Preparing your files...&quot; screen for a few seconds
        before the download links appear. Control that wait time and an
        optional video shown during it here.
      </p>

      <div className="flex max-w-3xl flex-col gap-3 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div>
          <h2 className="text-sm font-medium text-foreground">Wait time</h2>
          <p className="text-sm text-muted-foreground">
            How long the &quot;Preparing your files...&quot; screen shows
            before the download links appear, in seconds.
          </p>
        </div>
        <FreePdfAccessDurationForm locale={locale} defaultSeconds={durationSeconds} />
      </div>

      <div className="flex max-w-3xl flex-col gap-3 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div>
          <h2 className="text-sm font-medium text-foreground">
            Waiting-screen video (optional)
          </h2>
          <p className="text-sm text-muted-foreground">
            Shown while visitors wait — leave empty to show just the
            countdown.
          </p>
        </div>
        <HeroVideoUploader
          currentVideoUrl={video?.url ?? null}
          setAction={setVideoAction}
          clearAction={clearVideoAction}
        />
      </div>
    </div>
  );
}
