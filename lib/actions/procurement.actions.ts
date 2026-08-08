"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import {
  approveOnboardingRequest,
  createOnboardingRequest,
  rejectOnboardingRequest,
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
