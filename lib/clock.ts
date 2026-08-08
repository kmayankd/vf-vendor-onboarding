import type { SimulatedClock } from "@/lib/types";

const DAY_MS = 24 * 60 * 60 * 1000;

// Cached on globalThis so HMR in dev doesn't silently reset the virtual clock
// (same reasoning as the store singleton in lib/store/index.ts).
declare global {
  var __vfClock: SimulatedClock | undefined;
}

function createClock(): SimulatedClock {
  return { virtualNow: Date.now(), daysAdvanced: 0 };
}

const clockState: SimulatedClock =
  globalThis.__vfClock ?? (globalThis.__vfClock = createClock());

// Every createdAt/raisedAt/inviteSentAt/etc. timestamp anywhere in the app must
// come from this function, never Date.now()/new Date() directly — a stray
// real-time call silently breaks the reminder/escalation math.
export function now(): number {
  return clockState.virtualNow;
}

export function daysAdvanced(): number {
  return clockState.daysAdvanced;
}

// Callers that need to react to time passing (e.g. the reminder sweep in
// lib/domain/reminders.ts) call this directly; wired to the SimClockWidget in PR3.
export function advanceDays(n: number, onAdvance?: () => void): void {
  clockState.virtualNow += n * DAY_MS;
  clockState.daysAdvanced += n;
  onAdvance?.();
}

export function daysSince(pastMs: number): number {
  return (now() - pastMs) / DAY_MS;
}
