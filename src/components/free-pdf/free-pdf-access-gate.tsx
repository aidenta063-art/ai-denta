"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, Download, FileText, Loader2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { AutoplaySoundVideo } from "@/components/marketing/autoplay-sound-video";

type FreePdfFile = { id: string; fileName: string | null };

/** Shown right after the contact form: an optional admin-uploaded video
 * plus a one-time countdown (admin-configurable duration) before the
 * real download links appear. The countdown is a single bounded
 * setInterval that stops itself at zero — no auto-advancing or looping
 * behavior once revealed. */
export function FreePdfAccessGate({
  locale,
  durationSeconds,
  videoUrl,
  pdfs,
  labels,
}: {
  locale: Locale;
  durationSeconds: number;
  videoUrl: string | null;
  pdfs: FreePdfFile[];
  labels: {
    preparing: string;
    preparingDescription: string;
    downloadCta: string;
    guideLabel: string;
    bookPaidCta: string;
  };
}) {
  const [secondsLeft, setSecondsLeft] = useState(durationSeconds);
  const [revealed, setRevealed] = useState(durationSeconds <= 0);

  useEffect(() => {
    if (durationSeconds <= 0) return;
    const interval = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(interval);
          setRevealed(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [durationSeconds]);

  return (
    <div className="flex w-full flex-col items-center gap-6 py-6 text-center">
      {videoUrl && (
        <div className="flex w-full flex-col items-center gap-4">
          <AutoplaySoundVideo videoUrl={videoUrl} className="w-full" />
          <Link
            href="/booking/paid"
            locale={locale}
            className="flex h-11 w-fit items-center justify-center gap-2 rounded-xl bg-[#7E00C9] px-5 text-sm font-medium text-white transition-colors hover:bg-[#7E00C9]/90"
          >
            <CalendarCheck className="size-4" />
            {labels.bookPaidCta}
          </Link>
        </div>
      )}

      {!revealed ? (
        <>
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="size-8 animate-spin text-[#7E00C9]" />
            <h2 className="text-xl font-bold text-foreground">
              {labels.preparing}
            </h2>
            <p className="text-muted-foreground">
              {labels.preparingDescription}
            </p>
          </div>
          <p className="text-3xl font-semibold text-[#7E00C9]">{secondsLeft}</p>
        </>
      ) : (
        <div className="flex w-full flex-col gap-3 text-start">
          {pdfs.map((pdf, i) => (
            <div
              key={pdf.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-secondary/40 px-5 py-4"
            >
              <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground sm:text-base">
                <FileText className="size-4 shrink-0" />
                <span className="truncate">
                  {pdf.fileName ?? `${labels.guideLabel} ${i + 1}`}
                </span>
              </span>
              {/* Opens in a new tab so the browser's PDF viewer doesn't
                  replace this page — it stays open with the video on it. */}
              <Link
                href={`/free-pdf/download/${pdf.id}`}
                locale={locale}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#7E00C9] px-4 text-sm font-medium text-white transition-colors hover:bg-[#7E00C9]/90"
              >
                <Download className="size-4" />
                {labels.downloadCta}
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
