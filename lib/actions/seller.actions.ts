"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentSeller } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { getNeedsInfoQuery, getOnboardingRequest } from "@/lib/store/index";
import { uploadDocument } from "@/lib/domain/review";
import { respondToQuery } from "@/lib/domain/needsInfo";
import type { Team } from "@/lib/types";

export async function uploadDocumentAction(
  requestId: string,
  section: Team,
  checklistItemId: string,
  formData: FormData,
): Promise<void> {
  const seller = requireRole(await getCurrentSeller(), ["SELLER"]);

  const request = getOnboardingRequest(requestId);
  if (!request || request.sellerUserId !== seller.id) {
    redirect("/seller");
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    redirect(`/seller?requestId=${requestId}&error=${encodeURIComponent("Choose a file first.")}`);
  }

  uploadDocument({
    requestId,
    section,
    checklistItemId,
    uploadedByUserId: seller.id,
    fileName: file.name,
    fileSizeBytes: file.size,
  });

  revalidatePath("/seller");
  redirect(`/seller?requestId=${requestId}`);
}

export async function respondToQueryAction(
  queryId: string,
  requestId: string,
  formData: FormData,
): Promise<void> {
  const seller = requireRole(await getCurrentSeller(), ["SELLER"]);

  const query = getNeedsInfoQuery(queryId);
  const request = getOnboardingRequest(requestId);
  if (!query || !request || request.sellerUserId !== seller.id || query.onboardingRequestId !== requestId) {
    redirect("/seller");
  }

  const message = String(formData.get("message") ?? "").trim();
  if (message.length > 0) {
    respondToQuery(queryId, message);
  }

  revalidatePath("/seller");
  redirect(`/seller?requestId=${requestId}`);
}
