"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/authz";
import { AdminPermission } from "@/generated/prisma/enums";
import type { Locale } from "@/i18n/routing";
import {
  blockSlot,
  unblockSlot,
  deleteSlot,
} from "@/services/booking/appointments.service";

async function revalidateAppointments(locale: Locale) {
  revalidatePath(`/${locale}/dashboard/appointments`);
}

export async function blockSlotAction(locale: Locale, slotId: string) {
  await requirePermission(AdminPermission.APPOINTMENTS, locale);
  await blockSlot(slotId);
  await revalidateAppointments(locale);
}

export async function unblockSlotAction(locale: Locale, slotId: string) {
  await requirePermission(AdminPermission.APPOINTMENTS, locale);
  await unblockSlot(slotId);
  await revalidateAppointments(locale);
}

export async function deleteSlotAction(locale: Locale, slotId: string) {
  await requirePermission(AdminPermission.APPOINTMENTS, locale);
  await deleteSlot(slotId);
  await revalidateAppointments(locale);
}
