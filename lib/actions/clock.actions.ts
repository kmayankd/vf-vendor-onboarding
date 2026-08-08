"use server";

import { revalidatePath } from "next/cache";
import { advanceDays } from "@/lib/clock";

// PR3: UI-only, wired to a no-op sweep (runDueReminders lands in PR12 and will
// be passed as the onAdvance callback then).
export async function advanceClockDays(n: number): Promise<void> {
  advanceDays(n);
  revalidatePath("/", "layout");
}
