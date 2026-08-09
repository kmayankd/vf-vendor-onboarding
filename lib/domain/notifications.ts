import { getUser, nextId, saveNotification } from "@/lib/store/index";
import { now } from "@/lib/clock";
import type { OnboardingRequest } from "@/lib/types";

function notify(recipientUserId: string, subject: string, body: string, relatedEntityId: string): void {
  const recipient = getUser(recipientUserId);
  // Decision #15 — System Admin is a hard, permanent exclusion from onboarding notifications.
  if (!recipient || recipient.role === "SYSTEM_ADMIN") return;
  saveNotification({
    id: nextId("notif"),
    recipientUserId,
    channelsSimulated: ["IN_APP", "EMAIL"],
    subject,
    body,
    relatedEntityType: "ONBOARDING_REQUEST",
    relatedEntityId,
    createdAt: now(),
  });
}

// Decision #15 — fixed recipient set: seller, creating manager, current HR/Legal
// owners, and the Procurement Lead. Admin exclusion enforced in notify() itself.
export function notifyAllStakeholders(request: OnboardingRequest, message: string): void {
  const recipients = new Set<string>();
  if (request.sellerUserId) recipients.add(request.sellerUserId);
  recipients.add(request.createdByUserId);
  if (request.hrTeam.currentOwnerId) recipients.add(request.hrTeam.currentOwnerId);
  if (request.legalTeam.currentOwnerId) recipients.add(request.legalTeam.currentOwnerId);
  if (request.procurementDecidedByUserId) recipients.add(request.procurementDecidedByUserId);

  for (const id of recipients) {
    notify(id, "Onboarding request update", message, request.id);
  }
}
