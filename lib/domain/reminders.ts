import {
  getOnboardingRequest,
  listNeedsInfoQueriesForRequest,
  listOnboardingRequests,
  listOpenNeedsInfoQueries,
  saveNeedsInfoQuery,
  saveOnboardingRequest,
} from "@/lib/store/index";
import { daysSince, now } from "@/lib/clock";
import { notifyAllStakeholders } from "@/lib/domain/notifications";

const REMINDER_INTERVAL_DAYS = 5;
const MAX_REMINDERS = 3;

// Seller invite-login timers — 5-day reminders, up to 3, then escalates
// (SELLER_LOGIN_TIMEOUT) so Procurement gets an explicit "Reject – No
// Response" action rather than a silent auto-reject.
function sweepSellerLoginReminders(): void {
  for (const request of listOnboardingRequests()) {
    if (request.sellerLoggedInAt) continue;
    if (!request.inviteSentAt) continue;
    if (request.terminalRejection) continue;
    if (request.escalation && !request.escalation.resolved) continue;
    if (request.loginReminder.count >= MAX_REMINDERS) continue;

    const since = daysSince(request.loginReminder.lastSentAt ?? request.inviteSentAt);
    if (since < REMINDER_INTERVAL_DAYS) continue;

    request.loginReminder.count += 1;
    request.loginReminder.lastSentAt = now();
    if (request.loginReminder.count >= MAX_REMINDERS) {
      request.escalation = { type: "SELLER_LOGIN_TIMEOUT", escalatedAt: now(), resolved: false };
    }
    saveOnboardingRequest(request);
    notifyAllStakeholders(
      request,
      `Reminder ${request.loginReminder.count}/${MAX_REMINDERS}: vendor hasn't logged in yet.`,
    );
  }
}

// Needs-info query timers — same 5-day/3-reminder cadence, keyed off
// status !== 'RESOLVED'. A QueryResponse moves status to PARTIALLY_RESPONDED
// but does NOT reset the clock — only explicit resolution stops reminders.
function sweepQueryReminders(): void {
  for (const query of listOpenNeedsInfoQueries()) {
    if (query.reminderCount >= MAX_REMINDERS) continue;

    const since = daysSince(query.lastReminderAt ?? query.raisedAt);
    if (since < REMINDER_INTERVAL_DAYS) continue;

    query.reminderCount += 1;
    query.lastReminderAt = now();
    saveNeedsInfoQuery(query);

    const request = getOnboardingRequest(query.onboardingRequestId);
    if (!request) continue;
    if (query.reminderCount >= MAX_REMINDERS && (!request.escalation || request.escalation.resolved)) {
      request.escalation = { type: "QUERY_TIMEOUT", relatedQueryId: query.id, escalatedAt: now(), resolved: false };
      saveOnboardingRequest(request);
    }
    notifyAllStakeholders(
      request,
      `Reminder ${query.reminderCount}/${MAX_REMINDERS}: vendor hasn't responded to the ${query.team} query.`,
    );
  }
}

export function runDueReminders(): void {
  sweepSellerLoginReminders();
  sweepQueryReminders();
}

// Debug/demo helper for the escalation queue UI — surfaces which query (if
// any) triggered a QUERY_TIMEOUT escalation.
export function getEscalationQuery(requestId: string, relatedQueryId?: string) {
  if (!relatedQueryId) return undefined;
  return listNeedsInfoQueriesForRequest(requestId).find((q) => q.id === relatedQueryId);
}
