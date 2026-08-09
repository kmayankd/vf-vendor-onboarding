"use server";

import { revalidatePath } from "next/cache";
import { advanceDays } from "@/lib/clock";
import { runDueReminders } from "@/lib/domain/reminders";

export async function advanceClockDays(n: number): Promise<void> {
  advanceDays(n, runDueReminders);
  revalidatePath("/", "layout");
}

export async function runDueRemindersNow(): Promise<void> {
  runDueReminders();
  revalidatePath("/", "layout");
}
