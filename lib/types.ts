// Core domain types for VF. See the plan's Decisions Log for the reasoning behind
// each shape — references below point at the decision number, not re-explain it.

export type Role =
  | "SYSTEM_ADMIN"
  | "PROCUREMENT_MANAGER"
  | "FINANCE_MANAGER"
  | "HR_OFFICER"
  | "HR_MANAGER"
  | "LEGAL_OFFICER"
  | "LEGAL_MANAGER"
  | "SELLER";

// Role is immutable after creation (Decision #25) — enforced in the update action,
// not the type, since a User object still just carries a single Role value.
export interface User {
  id: string;
  name: string;
  email: string;
  username: string;
  role: Role;
  managerId?: string; // HR_OFFICER / LEGAL_OFFICER -> their manager's User.id
  vendorId?: string; // SELLER only -> the Vendor they represent (set by findOrCreateSellerUser)
  active: boolean;
  createdAt: number;
}

export interface Vendor {
  id: string;
  name: string;
  contactEmail: string;
  createdAt: number;
}

export interface Rfp {
  id: string;
  code: string;
  title?: string;
  createdAt: number;
}
// Vendor and Rfp are find-or-create by free-text name/code (matches the intake
// form's plain text inputs) — no separate CRUD UI. Match = case-insensitive, trimmed, exact.

export type TeamStatus = "NOT_STARTED" | "PENDING" | "NEEDS_INFO" | "APPROVED";
export type ReviewStage = "OFFICER" | "MANAGER" | "DONE";
export type Team = "HR" | "LEGAL";

export interface ReviewItemResult {
  checklistItemId: string;
  result: "PENDING" | "PASS" | "FAIL";
  note?: string; // vehicle for HR's undefined compliance check (Decision #9)
  reviewedAt?: number;
  // Per-item stale-data guard (Decision #14): the highest DocumentRecord.version
  // for this checklistItemId at the moment this result was recorded. Stale if a
  // newer document for the SAME item has since arrived.
  checkedAgainstDocVersion?: number;
}

export interface ReopenEvent {
  reopenedByUserId: string;
  reopenedAt: number;
  previousStatus: TeamStatus;
  poWasReverted: boolean;
  reason?: string;
}

export interface TeamReview {
  team: Team;
  status: TeamStatus;
  officerId?: string; // set by round-robin auto-assign (Decision #13), or absent if
  managerId?: string; // round-robin fell back straight to the manager (Decision #23)
  currentStage: ReviewStage;
  currentOwnerId?: string; // = officerId or managerId per currentStage; drives queue membership
  itemResults: ReviewItemResult[]; // carried over verbatim on officer-deletion reassignment
  enteredQueueAt?: number; // set when this section auto-transitions NOT_STARTED -> PENDING (Decision #12)
  approvedAt?: number;
  approvedByUserId?: string;
  approvalNote?: string;
  reopenedHistory: ReopenEvent[];
}
// No whole-review "lastDocSnapshotVersion" — stale-data guard is per-item (Decision #14),
// tracked via ReviewItemResult.checkedAgainstDocVersion instead.

export interface EscalationFlag {
  type: "SELLER_LOGIN_TIMEOUT" | "QUERY_TIMEOUT" | "DUPLICATE_ACTIVE_CONFLICT" | "OFFICER_REASSIGNMENT";
  relatedQueryId?: string;
  team?: Team; // OFFICER_REASSIGNMENT only — which section (hrTeam/legalTeam) needs reassignment
  escalatedAt: number;
  resolved: boolean;
}

export interface OnboardingRequest {
  id: string;
  vendorId: string;
  rfpId: string;
  createdByUserId: string;
  createdByRole: "FINANCE_MANAGER" | "PROCUREMENT_MANAGER";
  createdAt: number;

  // Added per Decision #8 (closure-gate fields the intake form didn't originally collect)
  budget?: string;
  timeline?: string;
  scopeOverview?: string;

  procurementApproval: "PENDING" | "APPROVED" | "REVISION_REQUESTED";
  procurementDecisionNote?: string;
  procurementDecidedAt?: number;
  procurementDecidedByUserId?: string; // Procurement Lead when Finance-created (Decision #18)

  sellerUserId?: string; // resolved via findOrCreateSellerUser(contactEmail) — Decision #3
  inviteSentAt?: number;
  sellerLoggedInAt?: number;
  loginReminder: { count: number; lastSentAt?: number };

  // Each of hrTeam/legalTeam independently enters PENDING the moment its own
  // section's documents are complete (Decision #12) — no combined submittedAt.
  hrTeam: TeamReview;
  legalTeam: TeamReview;

  pmNeedsInfoQueryId?: string; // Decision #5 — real NeedsInfoQuery, team='PROCUREMENT'

  poIssuedAt?: number;
  poIssuedByUserId?: string;
  poNumber?: string;

  escalation?: EscalationFlag;
  terminalRejection?: "REJECTED_NO_RESPONSE" | "REJECTED_DUPLICATE_CONFLICT"; // Decision #22
  terminalRejectionReason?: string;
  terminalRejectedAt?: number;
}

export type OverallStatus =
  | "PENDING_PROCUREMENT_APPROVAL"
  | "REVISION_REQUESTED"
  | "INVITE_SENT"
  | "DOCS_IN_PROGRESS"
  | "IN_REVIEW"
  | "NEEDS_INFO_OUTSTANDING"
  | "READY_FOR_CLOSURE"
  | "ESCALATED_NO_RESPONSE"
  | "PO_ISSUED"
  | "REJECTED_NO_RESPONSE";

export interface QueryResponse {
  id: string;
  respondedAt: number;
  message: string;
  documentIds: string[];
}

export interface NeedsInfoQuery {
  id: string;
  onboardingRequestId: string;
  team: "HR" | "LEGAL" | "PROCUREMENT"; // PROCUREMENT per Decision #5
  raisedByUserId: string;
  raisedByRole: Role;
  raisedAt: number;
  currentOwnerUserId: string; // updated by the reassignment cascade whenever review ownership changes
  message: string;
  relatedChecklistItemIds?: string[];
  status: "OPEN" | "PARTIALLY_RESPONDED" | "RESOLVED";
  reminderCount: number;
  lastReminderAt?: number;
  responses: QueryResponse[];
  resolvedAt?: number;
  resolvedByUserId?: string;
}

export interface DocumentRecord {
  id: string;
  onboardingRequestId: string;
  section: Team;
  checklistItemId: string;
  fileName: string;
  fileSizeBytes?: number;
  uploadedAt: number;
  uploadedByUserId: string;
  version: number;
  triggeredByQueryId?: string; // set when this upload is a direct response to a specific query (edge case #26)
}

export interface ChecklistDefinition {
  id: string;
  team: Team;
  order: number;
  title: string;
  description: string;
}

export interface CUDRequest {
  // Decision #4 — HR/Legal Manager only, targeting HR/Legal Officer
  id: string;
  requestedByUserId: string;
  requestedByRole: "HR_MANAGER" | "LEGAL_MANAGER";
  action: "CREATE" | "UPDATE" | "DELETE";
  targetUserId?: string;
  targetUserDraft?: Partial<
    Pick<User, "name" | "email" | "username" | "role" | "managerId">
  >;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reason?: string;
  createdAt: number;
  decidedAt?: number;
  decidedByUserId?: string;
  rejectionNote?: string;
}

export interface Notification {
  id: string;
  recipientUserId: string;
  channelsSimulated: Array<"EMAIL" | "IN_APP">;
  subject: string;
  body: string;
  relatedEntityType:
    | "ONBOARDING_REQUEST"
    | "CUD_REQUEST"
    | "NEEDS_INFO_QUERY"
    | "USER";
  relatedEntityId: string;
  createdAt: number;
  readAt?: number;
}

export interface AuditLogEntry {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  actorUserId?: string;
  actorRole?: Role;
  at: number;
  details?: Record<string, unknown>;
}

export interface SimulatedClock {
  virtualNow: number; // ms epoch
  daysAdvanced: number;
}
