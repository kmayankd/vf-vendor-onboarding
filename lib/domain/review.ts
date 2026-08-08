import {
  getOnboardingRequest,
  listDocumentsForRequest,
  nextId,
  nextRoundRobinOfficer,
  saveDocumentRecord,
  saveOnboardingRequest,
} from "@/lib/store/index";
import { now } from "@/lib/clock";
import type { ChecklistDefinition, DocumentRecord, Team, TeamReview } from "@/lib/types";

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
