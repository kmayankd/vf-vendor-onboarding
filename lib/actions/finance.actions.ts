"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { createOnboardingRequest, resubmitOnboardingRequest } from "@/lib/domain/onboarding";

function readString(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function createFinanceOnboardingRequestAction(
  formData: FormData,
): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["FINANCE_MANAGER"]);

  const { error } = createOnboardingRequest({
    createdByUserId: manager.id,
    createdByRole: "FINANCE_MANAGER",
    vendorName: readString(formData, "vendorName"),
    vendorContactEmail: readString(formData, "contactEmail"),
    rfpCode: readString(formData, "rfpCode"),
    budget: readString(formData, "budget") || undefined,
    timeline: readString(formData, "timeline") || undefined,
    scopeOverview: readString(formData, "scopeOverview") || undefined,
  });

  if (error) {
    redirect(`/finance/requests/new?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/finance/rfps");
  redirect("/finance/rfps");
}

export async function resubmitFinanceOnboardingRequestAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["FINANCE_MANAGER"]);

  resubmitOnboardingRequest(requestId, manager.id, {
    budget: readString(formData, "budget") || undefined,
    timeline: readString(formData, "timeline") || undefined,
    scopeOverview: readString(formData, "scopeOverview") || undefined,
  });

  revalidatePath("/finance/rfps");
  redirect("/finance/rfps");
}
