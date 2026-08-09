import { now, daysAdvanced } from "@/lib/clock";
import { advanceClockDays, runDueRemindersNow } from "@/lib/actions/clock.actions";

// Deliberately out-of-band styling (dashed border, monospace) so this reads as
// tooling, not product UI — visible to every logged-in demo user regardless of
// role, since Admin has no onboarding-flow access but the clock still drives
// onboarding-flow timers (Decision #16 in the Time simulation section).
export async function SimClockWidget() {
  const virtualDate = new Date(now());

  return (
    <div className="fixed bottom-md right-md z-50 bg-surface-container-lowest border border-dashed border-outline rounded-lg shadow-sm px-md py-sm flex items-center gap-sm text-body-sm font-body-sm">
      <span className="material-symbols-outlined text-outline" style={{ fontSize: 18 }}>
        schedule
      </span>
      <div className="flex flex-col leading-tight">
        <span className="font-mono text-on-surface">
          {virtualDate.toISOString().slice(0, 10)}
        </span>
        <span className="text-outline text-[10px]">+{daysAdvanced()}d simulated</span>
      </div>
      <form action={advanceClockDays.bind(null, 5)}>
        <button
          type="submit"
          className="px-sm py-xs rounded border border-outline-variant text-label-md font-label-md text-on-surface-variant hover:bg-surface-container-low"
        >
          +5 days
        </button>
      </form>
      <form action={advanceClockDays.bind(null, 1)}>
        <button
          type="submit"
          className="px-sm py-xs rounded border border-outline-variant text-label-md font-label-md text-on-surface-variant hover:bg-surface-container-low"
        >
          +1 day
        </button>
      </form>
      <form action={runDueRemindersNow}>
        <button
          type="submit"
          className="px-sm py-xs rounded border border-outline-variant text-label-md font-label-md text-on-surface-variant hover:bg-surface-container-low"
        >
          Run reminders
        </button>
      </form>
    </div>
  );
}
