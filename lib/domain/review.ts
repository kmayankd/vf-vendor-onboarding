import {
  getOnboardingRequest,
  getUser,
  listDocumentsForRequest,
  listOnboardingRequests,
  nextId,
  nextRoundRobinOfficer,
  saveDocumentRecord,
  saveNeedsInfoQuery,
  saveOnboardingRequest,
} from "@/lib/store/index";
import { now } from "@/lib/clock";
import type {
  ChecklistDefinition,
  DocumentRecord,
  OnboardingRequest,
  ReviewItemResult,
  Team,
  TeamReview,
} from "@/lib/types";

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
    // Decision #23 fallback — no active officers, skip straight to the manager.
    // (Manager auto-assignment lands with the deletion cascade in PR13; for now
    // this just leaves currentOwnerId unset if it's ever hit before PR13.)
    teamReview.currentStage = "MANAGER";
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
    // routes back to whoever raised it (edge case #16), resolved in PR10.
    void query;
    saveOnboardingRequest(request);
    return { success: true, outcome: "NEEDS_INFO" };
  }

  // Clean record -> routes to the officer's manager; tracker stays "pending"
  // (edge case: not "approved" yet, that's the manager's call in PR10).
  const officer = getUser(reviewerId);
  teamReview.currentStage = "MANAGER";
  teamReview.managerId = officer?.managerId;
  teamReview.currentOwnerId = officer?.managerId;
  saveOnboardingRequest(request);
  return { success: true, outcome: "ROUTED_TO_MANAGER" };
}
