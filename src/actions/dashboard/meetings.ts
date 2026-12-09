"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/authz";
import { AdminPermission, MeetingStatus } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import {
  MAX_NOTE_LENGTH,
  saveMeetingNote,
  setMeetingStatus,
} from "@/services/booking/meetings.service";

export async function setMeetingStatusAction(
  locale: Locale,
  bookingId: string,
  status: string,
) {
  await requirePermission(AdminPermission.MEETINGS, locale);
  if (!Object.values(MeetingStatus).includes(status as MeetingStatus)) return;

  await setMeetingStatus(bookingId, status as MeetingStatus);
  revalidatePath(`/${locale}/dashboard/meetings`);
}

export async function saveMeetingNoteAction(
  locale: Locale,
  bookingId: string,
  note: string,
) {
  await requirePermission(AdminPermission.MEETINGS, locale);

  const trimmed = note.trim().slice(0, MAX_NOTE_LENGTH);
  await saveMeetingNote(bookingId, trimmed || null);
  revalidatePath(`/${locale}/dashboard/meetings`);
}
