"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import {
  approveOnboardingRequest,
  createOnboardingRequest,
  issuePurchaseOrder,
  raiseProcurementQuery,
  rejectForNoResponse,
  rejectOnboardingRequest,
  resolveDuplicateConflict,
  seedDuplicateConflictScenario,
} from "@/lib/domain/onboarding";

function readString(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

// Decision #11 — always available, no "Finance Manager unavailable" gating.
export async function createProcurementOnboardingRequestAction(
  formData: FormData,
): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["PROCUREMENT_MANAGER"]);

  const { error } = createOnboardingRequest({
    createdByUserId: manager.id,
    createdByRole: "PROCUREMENT_MANAGER",
    vendorName: readString(formData, "vendorName"),
    vendorContactEmail: readString(formData, "contactEmail"),
    rfpCode: readString(formData, "rfpCode"),
    budget: readString(formData, "budget") || undefined,
    timeline: readString(formData, "timeline") || undefined,
    scopeOverview: readString(formData, "scopeOverview") || undefined,
  });

  if (error) {
    redirect(`/procurement/requests/new?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/procurement/approvals");
  redirect("/procurement/approvals");
}

export async function approveOnboardingRequestAction(requestId: string): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["PROCUREMENT_MANAGER"]);
  const { error } = approveOnboardingRequest(requestId, manager.id);
  if (error) {
    redirect(`/procurement/approvals?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/procurement/approvals");
  redirect("/procurement/approvals");
}

export async function issuePurchaseOrderAction(requestId: string): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["PROCUREMENT_MANAGER"]);
  const { error } = issuePurchaseOrder(requestId, manager.id);
  if (error) {
    redirect(`/procurement/rfps/${requestId}?error=${encodeURIComponent(error)}`);
  }
  revalidatePath(`/procurement/rfps/${requestId}`);
  redirect(`/procurement/rfps/${requestId}`);
}

export async function raiseProcurementQueryAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["PROCUREMENT_MANAGER"]);
  const message = readString(formData, "message");
  const { error } = raiseProcurementQuery(requestId, manager.id, message);
  if (error) {
    redirect(`/procurement/rfps/${requestId}?error=${encodeURIComponent(error)}`);
  }
  revalidatePath(`/procurement/rfps/${requestId}`);
  redirect(`/procurement/rfps/${requestId}`);
}

export async function rejectForNoResponseAction(requestId: string): Promise<void> {
  requireRole(await getCurrentUser(), ["PROCUREMENT_MANAGER"]);
  const { error } = rejectForNoResponse(requestId);
  if (error) {
    redirect(`/procurement/escalations?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/procurement/escalations");
  redirect("/procurement/escalations");
}

export async function resolveDuplicateConflictAction(requestId: string): Promise<void> {
  requireRole(await getCurrentUser(), ["PROCUREMENT_MANAGER"]);
  const { error } = resolveDuplicateConflict(requestId);
  if (error) {
    redirect(`/procurement/escalations?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/procurement/escalations");
  redirect("/procurement/escalations");
}

export async function seedDuplicateConflictScenarioAction(): Promise<void> {
  requireRole(await getCurrentUser(), ["PROCUREMENT_MANAGER"]);
  seedDuplicateConflictScenario();
  revalidatePath("/procurement/escalations");
  redirect("/procurement/escalations");
}

export async function rejectOnboardingRequestAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  requireRole(await getCurrentUser(), ["PROCUREMENT_MANAGER"]);
  const note = readString(formData, "note") || undefined;
  const { error } = rejectOnboardingRequest(requestId, note);
  if (error) {
    redirect(`/procurement/approvals?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/procurement/approvals");
  redirect("/procurement/approvals");
}
