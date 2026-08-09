"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { getUser } from "@/lib/store/index";
import { raiseCUDRequest, resubmitCUDRequest } from "@/lib/domain/cud";
import {
  approveTeamReview,
  delegateInheritedReview,
  escalateInheritedReviewToAdmin,
  getChecklistDefinitions,
  raiseManagerQuery,
  reopenTeamApproval,
  submitReview,
} from "@/lib/domain/review";

function readString(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function raiseLegalCUDRequestAction(formData: FormData): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["LEGAL_MANAGER"]);
  const action = readString(formData, "action") as "CREATE" | "UPDATE" | "DELETE";
  const targetUserId = readString(formData, "targetUserId") || undefined;
  const reason = readString(formData, "reason") || undefined;

  if (action !== "CREATE") {
    const target = targetUserId ? getUser(targetUserId) : undefined;
    if (!target || target.managerId !== manager.id) {
      redirect(
        `/legal/cud-requests/new?error=${encodeURIComponent("You can only request changes for officers reporting to you.")}`,
      );
    }
  }

  raiseCUDRequest({
    requestedByUserId: manager.id,
    requestedByRole: "LEGAL_MANAGER",
    action,
    targetUserId,
    targetUserDraft:
      action === "CREATE"
        ? {
            name: readString(formData, "name"),
            email: readString(formData, "email"),
            username: readString(formData, "username"),
            role: "LEGAL_OFFICER",
            managerId: manager.id,
          }
        : action === "UPDATE"
          ? {
              name: readString(formData, "name") || undefined,
              email: readString(formData, "email") || undefined,
              username: readString(formData, "username") || undefined,
            }
          : undefined,
    reason,
  });

  revalidatePath("/legal/cud-requests");
  redirect("/legal/cud-requests");
}

export async function submitLegalReviewAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const officer = requireRole(await getCurrentUser(), ["LEGAL_OFFICER"]);

  const submissions = getChecklistDefinitions("LEGAL").map((def) => ({
    checklistItemId: def.id,
    result: readString(formData, `result-${def.id}`) as "PASS" | "FAIL",
    note: readString(formData, `note-${def.id}`) || undefined,
    loadedVersion: Number(formData.get(`version-${def.id}`) ?? 0),
  }));

  const result = submitReview(requestId, "LEGAL", officer.id, submissions);

  if (result.outcome === "ROUTED_TO_MANAGER" || result.outcome === "NEEDS_INFO") {
    revalidatePath("/legal/queue");
    redirect("/legal/queue");
  }

  revalidatePath(`/legal/review/${requestId}`);
  if (result.staleItemIds && result.staleItemIds.length > 0) {
    redirect(
      `/legal/review/${requestId}?stale=${encodeURIComponent(result.staleItemIds.join(","))}`,
    );
  }
  redirect(`/legal/review/${requestId}`);
}

export async function approveLegalReviewAction(requestId: string, formData: FormData): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["LEGAL_MANAGER"]);
  const note = readString(formData, "note") || undefined;
  approveTeamReview(requestId, "LEGAL", manager.id, note);
  revalidatePath("/legal/queue");
  redirect("/legal/queue");
}

export async function requestLegalClarificationAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["LEGAL_MANAGER"]);
  const message = readString(formData, "message");
  raiseManagerQuery(requestId, "LEGAL", manager.id, message);
  revalidatePath("/legal/queue");
  redirect("/legal/queue");
}

export async function reopenLegalApprovalAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["LEGAL_MANAGER"]);
  const reason = readString(formData, "reason") || undefined;
  reopenTeamApproval(requestId, "LEGAL", manager.id, reason);
  revalidatePath("/legal/queue");
  redirect("/legal/queue");
}

export async function delegateLegalInheritedReviewAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["LEGAL_MANAGER"]);
  const newOfficerId = readString(formData, "newOfficerId");
  delegateInheritedReview(requestId, "LEGAL", manager.id, newOfficerId);
  revalidatePath("/legal/queue");
  redirect("/legal/queue");
}

export async function escalateLegalInheritedReviewAction(requestId: string): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["LEGAL_MANAGER"]);
  escalateInheritedReviewToAdmin(requestId, "LEGAL", manager.id);
  revalidatePath("/legal/queue");
  redirect("/legal/queue");
}

export async function resubmitLegalCUDRequestAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["LEGAL_MANAGER"]);
  const reason = readString(formData, "reason") || undefined;

  resubmitCUDRequest(requestId, manager.id, {
    reason,
    targetUserDraft: {
      name: readString(formData, "name") || undefined,
      email: readString(formData, "email") || undefined,
      username: readString(formData, "username") || undefined,
    },
  });

  revalidatePath("/legal/cud-requests");
  redirect("/legal/cud-requests");
}
