import {
  findRfpByCode,
  findVendorByName,
  getNeedsInfoQuery,
  getOnboardingRequest,
  getUser,
  getVendor,
  listOnboardingRequests,
  listUsersByRole,
  nextId,
  saveNeedsInfoQuery,
  saveOnboardingRequest,
  saveRfp,
  saveUser,
  saveVendor,
} from "@/lib/store/index";
import { now } from "@/lib/clock";
import { notifyAllStakeholders } from "@/lib/domain/notifications";
import { logAudit } from "@/lib/domain/audit";
import type {
  OnboardingRequest,
  OverallStatus,
  Rfp,
  Team,
  TeamReview,
  User,
  Vendor,
} from "@/lib/types";

// --- Vendor / RFP find-or-create --------------------------------------------
// Match = case-insensitive, trimmed, exact (Decision, "Flagged low-stakes assumptions").

export function findOrCreateVendor(name: string, contactEmail: string): Vendor {
  const existing = findVendorByName(name);
  if (existing) return existing;
  return saveVendor({ id: nextId("vendor"), name, contactEmail, createdAt: now() });
}

export function findOrCreateRfp(code: string, title?: string): Rfp {
  const existing = findRfpByCode(code);
  if (existing) return existing;
  return saveRfp({ id: nextId("rfp"), code, title, createdAt: now() });
}

// Decision #3 — reuse the same Seller account across invitations to the same
// contact email, so "same seller onboarded again for a second RFP" is really
// the same login, not a disconnected duplicate.
export function findOrCreateSellerUser(vendor: Vendor): User {
  const target = vendor.contactEmail.trim().toLowerCase();
  const existing = listUsersByRole("SELLER").find(
    (u) => u.email.trim().toLowerCase() === target,
  );
  if (existing) return existing;
  return saveUser({
    id: nextId("user"),
    name: vendor.name,
    email: vendor.contactEmail,
    username: vendor.contactEmail.split("@")[0],
    role: "SELLER",
    vendorId: vendor.id,
    active: true,
    createdAt: now(),
  });
}

// --- Derived status ----------------------------------------------------------
// Always computed fresh from current fields, never cached — this is what makes
// "concurrent HR+Legal approval landing near-simultaneously" a non-issue: the
// closure gate (PR11) reads hrTeam.status/legalTeam.status directly, not a
// stored snapshot that could race.
export function computeOverallStatus(r: OnboardingRequest): OverallStatus {
  if (r.terminalRejection) return "REJECTED_NO_RESPONSE";
  if (r.poIssuedAt) return "PO_ISSUED";
  if (r.escalation && !r.escalation.resolved) return "ESCALATED_NO_RESPONSE";
  if (r.procurementApproval === "REVISION_REQUESTED") return "REVISION_REQUESTED";
  if (r.procurementApproval === "PENDING") return "PENDING_PROCUREMENT_APPROVAL";
  // procurementApproval === 'APPROVED' from here on
  if (!r.sellerLoggedInAt) return "INVITE_SENT";
  const pmQueryOpen = r.pmNeedsInfoQueryId
    ? getNeedsInfoQuery(r.pmNeedsInfoQueryId)?.status !== "RESOLVED"
    : false;
  if (r.hrTeam.status === "NEEDS_INFO" || r.legalTeam.status === "NEEDS_INFO" || pmQueryOpen) {
    return "NEEDS_INFO_OUTSTANDING";
  }
  if (r.hrTeam.status === "APPROVED" && r.legalTeam.status === "APPROVED") {
    return "READY_FOR_CLOSURE";
  }
  if (r.hrTeam.status !== "NOT_STARTED" || r.legalTeam.status !== "NOT_STARTED") {
    return "IN_REVIEW";
  }
  return "DOCS_IN_PROGRESS";
}

// Only PO_ISSUED and REJECTED_NO_RESPONSE are "closed" — everything else still
// blocks a fresh vendor+RFP submission (edge cases #5/#12/#27).
export function isActiveStatus(status: OverallStatus): boolean {
  return status !== "PO_ISSUED" && status !== "REJECTED_NO_RESPONSE";
}

export function findActiveOnboardingRequest(
  vendorId: string,
  rfpId: string,
): OnboardingRequest | undefined {
  return listOnboardingRequests().find(
    (r) =>
      r.vendorId === vendorId &&
      r.rfpId === rfpId &&
      isActiveStatus(computeOverallStatus(r)),
  );
}

function initialTeamReview(team: Team): TeamReview {
  return {
    team,
    status: "NOT_STARTED",
    currentStage: "OFFICER",
    itemResults: [],
    reopenedHistory: [],
  };
}

// Sends the onboarding invite: resolves/creates the Seller account and stamps
// inviteSentAt. Called both for PM direct-create (immediately) and for the
// intake-approval path (on approve).
function sendInvite(request: OnboardingRequest): void {
  const vendor = getVendor(request.vendorId);
  if (!vendor) return;
  const seller = findOrCreateSellerUser(vendor);
  request.sellerUserId = seller.id;
  request.inviteSentAt = now();
  saveOnboardingRequest(request);
}

export interface CreateOnboardingRequestInput {
  createdByUserId: string;
  createdByRole: "FINANCE_MANAGER" | "PROCUREMENT_MANAGER";
  vendorName: string;
  vendorContactEmail: string;
  rfpCode: string;
  budget?: string;
  timeline?: string;
  scopeOverview?: string;
}

// Decision #17 — intake-time duplicate check is a hard validation block, no
// resolution flow (contrast the seller-login-time check in PR12/Decision #6).
// Decision #18 — PM-direct-created requests self-approve immediately (the
// Procurement Manager creating it *is* the approval) and go straight to
// invite; Finance-created requests land in the PM's PENDING approvals queue.
export function createOnboardingRequest(
  input: CreateOnboardingRequestInput,
): { request?: OnboardingRequest; error?: string } {
  const vendor = findOrCreateVendor(input.vendorName, input.vendorContactEmail);
  const rfp = findOrCreateRfp(input.rfpCode);

  if (findActiveOnboardingRequest(vendor.id, rfp.id)) {
    return {
      error: `${vendor.name} already has an active onboarding request for ${rfp.code}.`,
    };
  }

  const isDirectCreate = input.createdByRole === "PROCUREMENT_MANAGER";

  const request: OnboardingRequest = {
    id: nextId("req"),
    vendorId: vendor.id,
    rfpId: rfp.id,
    createdByUserId: input.createdByUserId,
    createdByRole: input.createdByRole,
    createdAt: now(),
    budget: input.budget,
    timeline: input.timeline,
    scopeOverview: input.scopeOverview,
    procurementApproval: isDirectCreate ? "APPROVED" : "PENDING",
    procurementDecidedByUserId: isDirectCreate ? input.createdByUserId : undefined,
    procurementDecidedAt: isDirectCreate ? now() : undefined,
    loginReminder: { count: 0 },
    hrTeam: initialTeamReview("HR"),
    legalTeam: initialTeamReview("LEGAL"),
  };
  saveOnboardingRequest(request);

  if (isDirectCreate) {
    sendInvite(request);
  }

  return { request };
}

export function listPendingProcurementApprovals(): OnboardingRequest[] {
  return listOnboardingRequests()
    .filter((r) => r.procurementApproval === "PENDING")
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function approveOnboardingRequest(
  id: string,
  procurementUserId: string,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(id);
  if (!request) return { success: false, error: "Request not found." };
  if (request.procurementApproval !== "PENDING") {
    return { success: false, error: "This request has already been decided." };
  }
  request.procurementApproval = "APPROVED";
  request.procurementDecidedAt = now();
  request.procurementDecidedByUserId = procurementUserId; // Decision #18 — Procurement Lead
  saveOnboardingRequest(request);
  sendInvite(request);
  return { success: true };
}

export function rejectOnboardingRequest(
  id: string,
  note: string | undefined,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(id);
  if (!request) return { success: false, error: "Request not found." };
  if (request.procurementApproval !== "PENDING") {
    return { success: false, error: "This request has already been decided." };
  }
  request.procurementApproval = "REVISION_REQUESTED";
  request.procurementDecisionNote = note;
  request.procurementDecidedAt = now();
  saveOnboardingRequest(request);
  return { success: true };
}

export function listOnboardingRequestsForCreator(
  createdByUserId: string,
): OnboardingRequest[] {
  return listOnboardingRequests()
    .filter((r) => r.createdByUserId === createdByUserId)
    .sort((a, b) => b.createdAt - a.createdAt);
}

// Edge case #5/#28 — the same seller can hold multiple concurrent RFPs; the
// portal lists all of them (all, not just active, so a closed one stays visible).
export function listOnboardingRequestsForSeller(sellerUserId: string): OnboardingRequest[] {
  return listOnboardingRequests()
    .filter((r) => r.sellerUserId === sellerUserId)
    .sort((a, b) => b.createdAt - a.createdAt);
}

// Stamps sellerLoggedInAt on every request tied to this seller that doesn't
// have it yet — logging in makes the whole portal (all their requests)
// visible at once, so this is what stops the invite-login reminder clock
// (PR12) for each of them.
export function markSellerLoggedIn(sellerUserId: string): void {
  for (const request of listOnboardingRequestsForSeller(sellerUserId)) {
    if (!request.sellerLoggedInAt) {
      request.sellerLoggedInAt = now();
      saveOnboardingRequest(request);
    }
  }
  // Edge case #9 — re-check for duplicate-active conflicts every time this
  // seller logs in (defensive; see flagDuplicateActiveConflicts for why this
  // is normally unreachable through the UI alone).
  flagDuplicateActiveConflicts(sellerUserId);
}

export function resubmitOnboardingRequest(
  id: string,
  financeUserId: string,
  updates: { budget?: string; timeline?: string; scopeOverview?: string },
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(id);
  if (!request) return { success: false, error: "Request not found." };
  if (request.createdByUserId !== financeUserId) {
    return { success: false, error: "You can only resubmit your own requests." };
  }
  if (request.procurementApproval !== "REVISION_REQUESTED") {
    return { success: false, error: "Only requests needing revision can be resubmitted." };
  }
  if (updates.budget !== undefined) request.budget = updates.budget;
  if (updates.timeline !== undefined) request.timeline = updates.timeline;
  if (updates.scopeOverview !== undefined) request.scopeOverview = updates.scopeOverview;
  request.procurementApproval = "PENDING";
  request.procurementDecisionNote = undefined;
  request.procurementDecidedAt = undefined;
  saveOnboardingRequest(request);
  return { success: true };
}

// Decision #1 — the closure gate is a 2-of-2 (HR + Legal) gate; Finance's
// status is informational only and never blocks PO issuance.
export function issuePurchaseOrder(
  requestId: string,
  issuedByUserId: string,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(requestId);
  if (!request) return { success: false, error: "Request not found." };
  if (request.poIssuedAt) return { success: false, error: "PO already issued." };
  if (request.hrTeam.status !== "APPROVED" || request.legalTeam.status !== "APPROVED") {
    return { success: false, error: "Both HR and Legal must approve before issuing a PO." };
  }

  if (request.pmNeedsInfoQueryId) {
    const query = getNeedsInfoQuery(request.pmNeedsInfoQueryId);
    if (query && query.status !== "RESOLVED") {
      query.status = "RESOLVED";
      query.resolvedAt = now();
      query.resolvedByUserId = issuedByUserId;
      saveNeedsInfoQuery(query);
    }
  }

  request.poIssuedAt = now();
  request.poIssuedByUserId = issuedByUserId;
  request.poNumber = `PO-${new Date(now()).getFullYear()}-${nextId("po").split("_")[1]}`;
  saveOnboardingRequest(request);
  logAudit({
    entityType: "ONBOARDING_REQUEST",
    entityId: requestId,
    action: "PO_ISSUED",
    actorUserId: issuedByUserId,
    details: { poNumber: request.poNumber },
  });
  notifyAllStakeholders(request, `Purchase Order ${request.poNumber} issued.`);
  return { success: true };
}

// Decision #5 — a real NeedsInfoQuery (team: 'PROCUREMENT'), same seller-facing
// panel and reminder/response mechanics as HR/Legal queries.
export function raiseProcurementQuery(
  requestId: string,
  managerId: string,
  message: string,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(requestId);
  if (!request) return { success: false, error: "Request not found." };
  if (request.pmNeedsInfoQueryId) {
    const existing = getNeedsInfoQuery(request.pmNeedsInfoQueryId);
    if (existing && existing.status !== "RESOLVED") {
      return { success: false, error: "A procurement query is already open for this request." };
    }
  }

  const manager = getUser(managerId);
  const query = saveNeedsInfoQuery({
    id: nextId("query"),
    onboardingRequestId: requestId,
    team: "PROCUREMENT",
    raisedByUserId: managerId,
    raisedByRole: manager?.role ?? "PROCUREMENT_MANAGER",
    raisedAt: now(),
    currentOwnerUserId: managerId,
    message,
    status: "OPEN",
    reminderCount: 0,
    responses: [],
  });
  request.pmNeedsInfoQueryId = query.id;
  saveOnboardingRequest(request);
  notifyAllStakeholders(request, "Procurement requested clarification from the vendor.");
  return { success: true };
}

export function listEscalatedRequests(): OnboardingRequest[] {
  return listOnboardingRequests().filter((r) => r.escalation && !r.escalation.resolved);
}

export function rejectForNoResponse(
  requestId: string,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(requestId);
  if (!request) return { success: false, error: "Request not found." };
  if (!request.escalation || request.escalation.resolved) {
    return { success: false, error: "This request isn't escalated." };
  }
  if (request.escalation.type === "DUPLICATE_ACTIVE_CONFLICT") {
    return { success: false, error: "Use the duplicate-conflict resolution action for this escalation." };
  }
  request.terminalRejection = "REJECTED_NO_RESPONSE";
  request.terminalRejectedAt = now();
  request.escalation.resolved = true;
  saveOnboardingRequest(request);
  notifyAllStakeholders(request, "Request rejected — vendor did not respond in time.");
  return { success: true };
}

// Decision #6 — PM must explicitly pick which of two conflicting active
// requests to close; no silent override. Called on the request being closed.
export function resolveDuplicateConflict(
  requestId: string,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(requestId);
  if (!request) return { success: false, error: "Request not found." };
  if (
    !request.escalation ||
    request.escalation.type !== "DUPLICATE_ACTIVE_CONFLICT" ||
    request.escalation.resolved
  ) {
    return { success: false, error: "This request isn't part of an open duplicate conflict." };
  }
  request.terminalRejection = "REJECTED_DUPLICATE_CONFLICT";
  request.terminalRejectedAt = now();
  request.escalation.resolved = true;
  saveOnboardingRequest(request);

  // The sibling request(s) for the same vendor+RFP are no longer conflicted —
  // clear their flag too so they drop out of the escalation queue.
  for (const other of listOnboardingRequests()) {
    if (other.id === request.id) continue;
    if (
      other.vendorId === request.vendorId &&
      other.rfpId === request.rfpId &&
      other.escalation?.type === "DUPLICATE_ACTIVE_CONFLICT" &&
      !other.escalation.resolved
    ) {
      other.escalation.resolved = true;
      saveOnboardingRequest(other);
    }
  }

  notifyAllStakeholders(request, "Duplicate onboarding request closed by Procurement.");
  return { success: true };
}

// Edge case #9 (Decision #24) — normally unreachable once intake-time blocking
// (PR6) works, since two actives for the same vendor+RFP can never coexist.
// Flags every active request sharing a vendor+RFP pair so Procurement must
// explicitly resolve the conflict (Decision #6) rather than it going unnoticed.
export function flagDuplicateActiveConflicts(sellerUserId: string): void {
  const active = listOnboardingRequestsForSeller(sellerUserId).filter((r) =>
    isActiveStatus(computeOverallStatus(r)),
  );
  const byKey = new Map<string, OnboardingRequest[]>();
  for (const r of active) {
    const key = `${r.vendorId}::${r.rfpId}`;
    const list = byKey.get(key) ?? [];
    list.push(r);
    byKey.set(key, list);
  }
  for (const group of byKey.values()) {
    if (group.length < 2) continue;
    for (const r of group) {
      if (!r.escalation || r.escalation.resolved) {
        r.escalation = { type: "DUPLICATE_ACTIVE_CONFLICT", escalatedAt: now(), resolved: false };
        saveOnboardingRequest(r);
      }
    }
  }
}

// Demo/testing aid only (Decision #24) — directly constructs two active
// requests for the same vendor+RFP+seller, bypassing createOnboardingRequest's
// hard block, since that's the only way to reach edge case #9 for a demo.
export function seedDuplicateConflictScenario(): OnboardingRequest[] {
  const vendor = findOrCreateVendor("Duplicate Conflict Co", "ops@duplicateconflict.example");
  const rfp = findOrCreateRfp("RFP-DEMO-DUPLICATE");
  const seller = findOrCreateSellerUser(vendor);

  const requests: OnboardingRequest[] = [];
  for (let i = 0; i < 2; i++) {
    const request: OnboardingRequest = {
      id: nextId("req"),
      vendorId: vendor.id,
      rfpId: rfp.id,
      createdByUserId: "user-procurement-manager",
      createdByRole: "PROCUREMENT_MANAGER",
      createdAt: now(),
      budget: "50000",
      timeline: "Q3 2026",
      scopeOverview: `Demo duplicate-conflict scenario, request ${i + 1} of 2.`,
      procurementApproval: "APPROVED",
      procurementDecidedByUserId: "user-procurement-manager",
      procurementDecidedAt: now(),
      sellerUserId: seller.id,
      inviteSentAt: now(),
      loginReminder: { count: 0 },
      hrTeam: initialTeamReview("HR"),
      legalTeam: initialTeamReview("LEGAL"),
    };
    saveOnboardingRequest(request);
    requests.push(request);
  }
  flagDuplicateActiveConflicts(seller.id);
  return requests;
}

export function resolveProcurementQuery(
  requestId: string,
  managerId: string,
): { success: boolean; error?: string } {
  const request = getOnboardingRequest(requestId);
  if (!request || !request.pmNeedsInfoQueryId) {
    return { success: false, error: "No open procurement query for this request." };
  }
  const query = getNeedsInfoQuery(request.pmNeedsInfoQueryId);
  if (!query || query.status === "RESOLVED") {
    return { success: false, error: "No open procurement query for this request." };
  }
  query.status = "RESOLVED";
  query.resolvedAt = now();
  query.resolvedByUserId = managerId;
  saveNeedsInfoQuery(query);
  return { success: true };
}
