import {
  getOnboardingRequest,
  getUser,
  listDocumentsForRequest,
  listNeedsInfoQueriesForRequest,
  listOnboardingRequests,
  listUsersByRole,
  nextId,
  nextRoundRobinOfficer,
  saveDocumentRecord,
  saveNeedsInfoQuery,
  saveOnboardingRequest,
} from "@/lib/store/index";
import { now } from "@/lib/clock";
import { notifyAllStakeholders } from "@/lib/domain/notifications";
import { logAudit } from "@/lib/domain/audit";
import type {
  ChecklistDefinition,
  DocumentRecord,
  OnboardingRequest,
  ReviewItemResult,
  Team,
  TeamReview,
} from "@/lib/types";

function resolveOpenQueriesForTeam(requestId: string, team: Team, resolvedByUserId: string): void {
  for (const query of listNeedsInfoQueriesForRequest(requestId)) {
    if (query.team !== team || query.status === "RESOLVED") continue;
    query.status = "RESOLVED";
    query.resolvedAt = now();
    query.resolvedByUserId = resolvedByUserId;
    saveNeedsInfoQuery(query);
  }
}

// HR (4) and LEGAL (8) checklist items — fixed, static definitions, not stored
// in the mutable store. Decision #9: the HR compliance-check item is generic
// pass/fail + free-text note, no predefined sub-items.
export const HR_CHECKLIST: ChecklistDefinition[] = [
  { id: "hr-sow", team: "HR", order: 1, title: "Statement of Work", description: "Signed or not." },
  {
    id: "hr-bgv",
    team: "HR",
    order: 2,
    title: "Background Verification",
    description: "Background verification of vendor employees.",
  },
  {
    id: "hr-salary-advice",
    team: "HR",
    order: 3,
    title: "Salary Advice",
    description: "For HR-resource vendors.",
  },
  {
    id: "hr-compliance",
    team: "HR",
    order: 4,
    title: "Compliance Check",
    description: "Whether the correct proofs have been uploaded and if everything including insurance are in order.",
  },
];

export const LEGAL_CHECKLIST: ChecklistDefinition[] = [
  {
    id: "legal-identity-docs",
    team: "LEGAL",
    order: 1,
    title: "Legal & Identity Documents",
    description: "Core legal and identity documentation.",
  },
  {
    id: "legal-tax-financial-docs",
    team: "LEGAL",
    order: 2,
    title: "Tax & Financial Documents",
    description: "Tax and financial documentation.",
  },
  {
    id: "legal-compliance-risk-docs",
    team: "LEGAL",
    order: 3,
    title: "Compliance & Risk Documents",
    description: "Compliance and risk documentation.",
  },
  {
    id: "legal-identity-ocr-match",
    team: "LEGAL",
    order: 4,
    title: "Identity / OCR Match",
    description: "Identity verification via OCR match.",
  },
  {
    id: "legal-bank-verification",
    team: "LEGAL",
    order: 5,
    title: "Bank Verification",
    description: "Bank account verification.",
  },
  {
    id: "legal-tax-statutory-checks",
    team: "LEGAL",
    order: 6,
    title: "Tax & Statutory Checks",
    description: "Tax and statutory compliance checks.",
  },
  {
    id: "legal-license-validation-risk-score",
    team: "LEGAL",
    order: 7,
    title: "License Validation / Risk Score",
    description: "License validation by risk score.",
  },
  {
    id: "legal-contract-execution",
    team: "LEGAL",
    order: 8,
    title: "Contract Execution",
    description: "Contract execution status.",
  },
];

export function getChecklistDefinitions(team: Team): ChecklistDefinition[] {
  return team === "HR" ? HR_CHECKLIST : LEGAL_CHECKLIST;
}

// Decision #12 — no unified "Submit" gate. The moment the seller uploads the
// FIRST document to a section, that section auto-transitions NOT_STARTED ->
// PENDING and round-robin auto-assigns an officer (edge case #14: "populates
// automatically... no separate trigger step"). Completeness of the section is
// the officer's call during review (a missing item just reads as a FAIL).
function maybeActivateSection(request: { hrTeam: TeamReview; legalTeam: TeamReview }, section: Team) {
  const teamReview = section === "HR" ? request.hrTeam : request.legalTeam;
  if (teamReview.status !== "NOT_STARTED") return;

  const officer = nextRoundRobinOfficer(section);
  teamReview.status = "PENDING";
  teamReview.enteredQueueAt = now();
  if (officer) {
    teamReview.officerId = officer.id;
    teamReview.currentStage = "OFFICER";
    teamReview.currentOwnerId = officer.id;
  } else {
    // Decision #23 fallback — no active officers left for this team, skip
    // straight to the manager.
    const manager = listUsersByRole(section === "HR" ? "HR_MANAGER" : "LEGAL_MANAGER")[0];
    teamReview.currentStage = "MANAGER";
    teamReview.managerId = manager?.id;
    teamReview.currentOwnerId = manager?.id;
  }
}

export function uploadDocument(input: {
  requestId: string;
  section: Team;
  checklistItemId: string;
  uploadedByUserId: string;
  fileName: string;
  fileSizeBytes?: number;
  triggeredByQueryId?: string;
}): { document?: DocumentRecord; error?: string } {
  const request = getOnboardingRequest(input.requestId);
  if (!request) return { error: "Request not found." };

  const existingForItem = listDocumentsForRequest(input.requestId, input.section).filter(
    (d) => d.checklistItemId === input.checklistItemId,
  );
  const nextVersion = existingForItem.length > 0 ? Math.max(...existingForItem.map((d) => d.version)) + 1 : 1;

  const document: DocumentRecord = {
    id: nextId("doc"),
    onboardingRequestId: input.requestId,
    section: input.section,
    checklistItemId: input.checklistItemId,
    fileName: input.fileName,
    fileSizeBytes: input.fileSizeBytes,
    uploadedAt: now(),
    uploadedByUserId: input.uploadedByUserId,
    version: nextVersion,
    triggeredByQueryId: input.triggeredByQueryId,
  };
  saveDocumentRecord(document);

  maybeActivateSection(request, input.section);
  saveOnboardingRequest(request);

  return { document };
}

// Highest DocumentRecord.version currently on file for a checklist item, or 0
// if nothing's been uploaded yet — the baseline the per-item stale-data guard
// (Decision #14) compares against.
export function getCurrentDocVersion(
  requestId: string,
  section: Team,
  checklistItemId: string,
): number {
  const docs = listDocumentsForRequest(requestId, section).filter(
    (d) => d.checklistItemId === checklistItemId,
  );
  return docs.length > 0 ? Math.max(...docs.map((d) => d.version)) : 0;
}

// Reviews currently sitting with this officer, in either team (only requests
// still at the OFFICER stage and not yet approved — a clean review moves
// currentStage to MANAGER and leaves the officer's queue).
export function getOfficerQueue(officerId: string, team: Team): OnboardingRequest[] {
  return listOnboardingRequests().filter((r) => {
    const tr = team === "HR" ? r.hrTeam : r.legalTeam;
    return tr.currentStage === "OFFICER" && tr.currentOwnerId === officerId;
  });
}

export interface ReviewItemSubmission {
  checklistItemId: string;
  result: "PASS" | "FAIL";
  note?: string;
  loadedVersion: number; // doc version the reviewer saw when the form was rendered
}

export interface SubmitReviewResult {
  success: boolean;
  error?: string;
  staleItemIds?: string[]; // items whose document changed since the form loaded —
  // their submitted result was NOT saved; everything else was.
  outcome?: "NEEDS_INFO" | "ROUTED_TO_MANAGER" | "INCOMPLETE";
}

// Decision #14 — the stale-data guard is per item, not whole-review: a
// document that changed for item D since the reviewer loaded the page only
// invalidates D's submission, leaving A/B/C's marks (already valid) saved.
// Edge case #19 — any single failing item counts as an issue, no partial-pass
// threshold. Edge case #20 — can't approve/reject against stale data, so the
// overall PASS/FAIL decision is only made once every item has a fresh mark.
export function submitReview(
  requestId: string,
  team: Team,
  reviewerId: string,
  submissions: ReviewItemSubmission[],
): SubmitReviewResult {
  const request = getOnboardingRequest(requestId);
  if (!request) return { success: false, error: "Request not found." };
  const teamReview = team === "HR" ? request.hrTeam : request.legalTeam;
  if (teamReview.currentStage !== "OFFICER" || teamReview.currentOwnerId !== reviewerId) {
    return { success: false, error: "This review isn't assigned to you." };
  }

  const staleItemIds: string[] = [];
  for (const sub of submissions) {
    const currentVersion = getCurrentDocVersion(requestId, team, sub.checklistItemId);
    if (currentVersion > sub.loadedVersion) {
      staleItemIds.push(sub.checklistItemId);
      continue; // leave any prior stored result for this item untouched
    }
    const existing = teamReview.itemResults.find((r) => r.checklistItemId === sub.checklistItemId);
    const entry: ReviewItemResult = {
      checklistItemId: sub.checklistItemId,
      result: sub.result,
      note: sub.note,
      reviewedAt: now(),
      checkedAgainstDocVersion: currentVersion,
    };
    if (existing) {
      Object.assign(existing, entry);
    } else {
      teamReview.itemResults.push(entry);
    }
  }

  const definitions = getChecklistDefinitions(team);
  const allReviewed = definitions.every((def) =>
    teamReview.itemResults.some((r) => r.checklistItemId === def.id && (r.result === "PASS" || r.result === "FAIL")),
  );

  if (!allReviewed || staleItemIds.length > 0) {
    saveOnboardingRequest(request);
    return { success: true, staleItemIds, outcome: "INCOMPLETE" };
  }

  const anyFail = teamReview.itemResults.some((r) => r.result === "FAIL");
  if (anyFail) {
    const reviewer = getUser(reviewerId);
    const query = saveNeedsInfoQuery({
      id: nextId("query"),
      onboardingRequestId: requestId,
      team,
      raisedByUserId: reviewerId,
      raisedByRole: reviewer?.role ?? "HR_OFFICER",
      raisedAt: now(),
      currentOwnerUserId: reviewerId,
      message: definitions
        .filter((def) => teamReview.itemResults.find((r) => r.checklistItemId === def.id)?.result === "FAIL")
        .map((def) => `${def.title}: ${teamReview.itemResults.find((r) => r.checklistItemId === def.id)?.note ?? "issue found"}`)
        .join("; "),
      relatedChecklistItemIds: definitions
        .filter((def) => teamReview.itemResults.find((r) => r.checklistItemId === def.id)?.result === "FAIL")
        .map((def) => def.id),
      status: "OPEN",
      reminderCount: 0,
      responses: [],
    });
    teamReview.status = "NEEDS_INFO";
    // currentStage/currentOwnerId stay with the officer — the seller's response
    // routes back to whoever raised it (edge case #16).
    void query;
    saveOnboardingRequest(request);
    notifyAllStakeholders(request, `${team} review needs more information from the vendor.`);
    return { success: true, outcome: "NEEDS_INFO" };
  }

  // Clean record -> routes to the officer's manager; tracker stays "pending"
  // (not "approved" yet, that's the manager's call). A clean re-review also
  // resolves any open query this officer previously raised for this team.
  const officer = getUser(reviewerId);
  teamReview.status = "PENDING";
  teamReview.currentStage = "MANAGER";
  teamReview.managerId = officer?.managerId;
  teamReview.currentOwnerId = officer?.managerId;
  resolveOpenQueriesForTeam(requestId, team, reviewerId);
  saveOnboardingRequest(request);
  return { success: true, outcome: "ROUTED_TO_MANAGER" };
}

// Requests currently sitting with this manager for final approval — routed
// here by a clean officer review (submitReview) or reopened back to review by
// the manager themself.
export function getManagerQueue(managerId: string, team: Team): OnboardingRequest[] {
  return listOnboardingRequests().filter((r) => {
    const tr = team === "HR" ? r.hrTeam : r.legalTeam;
    return tr.currentStage === "MANAGER" && tr.currentOwnerId === managerId;
  });
}

// Requests this manager has already approved — kept discoverable so they can
// use the Reopen action (Decision #1 — lives only on this workspace).
export function getManagerApprovedList(managerId: string, team: Team): OnboardingRequest[] {
  return listOnboardingRequests().filter((r) => {
    const tr = team === "HR" ? r.hrTeam : r.legalTeam;
    return tr.status === "APPROVED" && tr.approvedByUserId === managerId;
  });
}

export function approveTeamReview(
  requestId: string,
  team: Team,
  managerId: string,
  note?: string,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(requestId);
  if (!request) return { success: false, error: "Request not found." };
  const teamReview = team === "HR" ? request.hrTeam : request.legalTeam;
  if (teamReview.currentStage !== "MANAGER" || teamReview.currentOwnerId !== managerId) {
    return { success: false, error: "This approval isn't assigned to you." };
  }

  teamReview.status = "APPROVED";
  teamReview.approvedAt = now();
  teamReview.approvedByUserId = managerId;
  teamReview.approvalNote = note;
  teamReview.currentStage = "DONE";
  teamReview.currentOwnerId = undefined;
  resolveOpenQueriesForTeam(requestId, team, managerId);
  saveOnboardingRequest(request);
  logAudit({
    entityType: "ONBOARDING_REQUEST",
    entityId: requestId,
    action: "APPROVE_REVIEW",
    actorUserId: managerId,
    details: { team },
  });
  notifyAllStakeholders(request, `${team} approved this onboarding request.`);
  return { success: true };
}

// Manager's own "Request Clarification" — a real NeedsInfoQuery (Decision #15
// notification pipeline), owned by the manager since they raised it.
export function raiseManagerQuery(
  requestId: string,
  team: Team,
  managerId: string,
  message: string,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(requestId);
  if (!request) return { success: false, error: "Request not found." };
  const teamReview = team === "HR" ? request.hrTeam : request.legalTeam;
  if (teamReview.currentStage !== "MANAGER" || teamReview.currentOwnerId !== managerId) {
    return { success: false, error: "This approval isn't assigned to you." };
  }

  const manager = getUser(managerId);
  saveNeedsInfoQuery({
    id: nextId("query"),
    onboardingRequestId: requestId,
    team,
    raisedByUserId: managerId,
    raisedByRole: manager?.role ?? (team === "HR" ? "HR_MANAGER" : "LEGAL_MANAGER"),
    raisedAt: now(),
    currentOwnerUserId: managerId,
    message,
    status: "OPEN",
    reminderCount: 0,
    responses: [],
  });
  teamReview.status = "NEEDS_INFO";
  saveOnboardingRequest(request);
  notifyAllStakeholders(request, `${team} requested clarification from the vendor.`);
  return { success: true };
}

// Idempotent reopen (see Architecture note on why no locks are needed): a
// second back-to-back reopen from the other team reads wasPoIssued = false
// and sends only its own plain notice, no duplicate PO-reversal notification.
export function reopenTeamApproval(
  requestId: string,
  team: Team,
  actorUserId: string,
  reason?: string,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(requestId);
  if (!request) return { success: false, error: "Request not found." };
  const teamReview = team === "HR" ? request.hrTeam : request.legalTeam;
  if (teamReview.status !== "APPROVED") {
    return { success: false, error: "Only an approved review can be reopened." };
  }

  const wasPoIssued = request.poIssuedAt != null;
  teamReview.reopenedHistory.push({
    reopenedByUserId: actorUserId,
    reopenedAt: now(),
    previousStatus: "APPROVED",
    poWasReverted: wasPoIssued,
    reason,
  });
  teamReview.status = "PENDING";
  teamReview.approvedAt = undefined;
  teamReview.approvedByUserId = undefined;
  teamReview.approvalNote = undefined;
  teamReview.currentStage = teamReview.officerId ? "OFFICER" : "MANAGER";
  teamReview.currentOwnerId = teamReview.officerId ?? actorUserId;

  if (wasPoIssued) {
    request.poIssuedAt = undefined;
    request.poIssuedByUserId = undefined;
    request.poNumber = undefined;
  }
  saveOnboardingRequest(request);
  logAudit({
    entityType: "ONBOARDING_REQUEST",
    entityId: requestId,
    action: "REOPEN_APPROVAL",
    actorUserId: actorUserId,
    details: { team, poWasReverted: wasPoIssued, reason },
  });
  notifyAllStakeholders(
    request,
    wasPoIssued
      ? `PO reversed — ${team} approval was reopened.`
      : `${team} approval was reopened; status reverted to pending.`,
  );
  return { success: true };
}

// Items a manager has inherited from a deleted officer — still logically at
// the OFFICER stage (itemResults/checkedAgainstDocVersion untouched) but
// currentOwnerId now points at the manager, who must Delegate or Escalate
// (Decision #16) rather than review it themselves.
export function getInheritedQueue(managerId: string, team: Team): OnboardingRequest[] {
  return listOnboardingRequests().filter((r) => {
    const tr = team === "HR" ? r.hrTeam : r.legalTeam;
    const alreadyEscalated =
      r.escalation?.type === "OFFICER_REASSIGNMENT" && r.escalation.team === team && !r.escalation.resolved;
    return (
      tr.currentStage === "OFFICER" &&
      tr.currentOwnerId === managerId &&
      tr.officerId !== managerId &&
      !alreadyEscalated
    );
  });
}

// Decision #11/#16 — officer deletion cascades reassignment to the officer's
// manager (who then delegates or escalates) rather than being blocked like a
// manager deletion is. Preserves itemResults/checkedAgainstDocVersion exactly
// (never touched here) and updates any open query's currentOwnerUserId too,
// so "seller's response routes to whoever currently owns it" stays correct.
export function cascadeReassignOfficerReviews(officerId: string): void {
  const officer = getUser(officerId);
  if (!officer || !officer.managerId) return;

  for (const request of listOnboardingRequests()) {
    for (const team of ["HR", "LEGAL"] as const) {
      const tr = team === "HR" ? request.hrTeam : request.legalTeam;
      if (tr.officerId === officerId && tr.currentStage === "OFFICER") {
        tr.currentOwnerId = officer.managerId;
        saveOnboardingRequest(request);
        logAudit({
          entityType: "ONBOARDING_REQUEST",
          entityId: request.id,
          action: "OFFICER_DELETED_REASSIGN_TO_MANAGER",
          actorUserId: officerId,
          details: { team, managerId: officer.managerId },
        });
      }
      for (const query of listNeedsInfoQueriesForRequest(request.id)) {
        if (query.team === team && query.currentOwnerUserId === officerId && query.status !== "RESOLVED") {
          query.currentOwnerUserId = officer.managerId;
          saveNeedsInfoQuery(query);
        }
      }
    }
  }
}

// Manager's choice #1 for an inherited item — hand it to a specific still-
// active officer on the same team, preserving all partial review state.
export function delegateInheritedReview(
  requestId: string,
  team: Team,
  managerId: string,
  newOfficerId: string,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(requestId);
  if (!request) return { success: false, error: "Request not found." };
  const teamReview = team === "HR" ? request.hrTeam : request.legalTeam;
  if (teamReview.currentStage !== "OFFICER" || teamReview.currentOwnerId !== managerId) {
    return { success: false, error: "This item isn't assigned to you." };
  }
  const newOfficer = getUser(newOfficerId);
  if (!newOfficer || !newOfficer.active) return { success: false, error: "Officer not found." };

  teamReview.officerId = newOfficerId;
  teamReview.currentOwnerId = newOfficerId;
  saveOnboardingRequest(request);
  logAudit({
    entityType: "ONBOARDING_REQUEST",
    entityId: requestId,
    action: "DELEGATE_INHERITED_REVIEW",
    actorUserId: managerId,
    details: { team, newOfficerId },
  });
  return { success: true };
}

// Manager's choice #2 for an inherited item — Decision #16, a manual choice,
// not a detected condition. Surfaces on /admin/escalations as a reassign-only
// stub (Decision #7) with no document access.
export function escalateInheritedReviewToAdmin(
  requestId: string,
  team: Team,
  managerId: string,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(requestId);
  if (!request) return { success: false, error: "Request not found." };
  const teamReview = team === "HR" ? request.hrTeam : request.legalTeam;
  if (teamReview.currentStage !== "OFFICER" || teamReview.currentOwnerId !== managerId) {
    return { success: false, error: "This item isn't assigned to you." };
  }

  request.escalation = { type: "OFFICER_REASSIGNMENT", team, escalatedAt: now(), resolved: false };
  saveOnboardingRequest(request);
  logAudit({
    entityType: "ONBOARDING_REQUEST",
    entityId: requestId,
    action: "ESCALATE_TO_ADMIN",
    actorUserId: managerId,
    details: { team },
  });
  return { success: true };
}

// Decision #7 — bare queue entry only (which team, no document/vendor detail);
// Admin's only action is picking a different officer to hand it to.
export function listAdminEscalatedItems(): { request: OnboardingRequest; team: Team }[] {
  const items: { request: OnboardingRequest; team: Team }[] = [];
  for (const request of listOnboardingRequests()) {
    if (request.escalation?.type === "OFFICER_REASSIGNMENT" && !request.escalation.resolved && request.escalation.team) {
      items.push({ request, team: request.escalation.team });
    }
  }
  return items;
}

export function reassignEscalatedReviewToOfficer(
  requestId: string,
  adminUserId: string,
  newOfficerId: string,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(requestId);
  if (!request) return { success: false, error: "Request not found." };
  if (request.escalation?.type !== "OFFICER_REASSIGNMENT" || request.escalation.resolved || !request.escalation.team) {
    return { success: false, error: "This request isn't awaiting admin reassignment." };
  }
  const team = request.escalation.team;
  const newOfficer = getUser(newOfficerId);
  if (!newOfficer || !newOfficer.active) return { success: false, error: "Officer not found." };

  const teamReview = team === "HR" ? request.hrTeam : request.legalTeam;
  teamReview.officerId = newOfficerId;
  teamReview.currentOwnerId = newOfficerId;
  request.escalation.resolved = true;
  saveOnboardingRequest(request);
  logAudit({
    entityType: "ONBOARDING_REQUEST",
    entityId: requestId,
    action: "ADMIN_REASSIGN",
    actorUserId: adminUserId,
    details: { team, newOfficerId },
  });
  return { success: true };
}
