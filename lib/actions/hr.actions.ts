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

export async function raiseHrCUDRequestAction(formData: FormData): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["HR_MANAGER"]);
  const action = readString(formData, "action") as "CREATE" | "UPDATE" | "DELETE";
  const targetUserId = readString(formData, "targetUserId") || undefined;
  const reason = readString(formData, "reason") || undefined;

  // Managers can only raise CUD requests about officers who already report to
  // them (UPDATE/DELETE) — CREATE always targets a brand-new HR_OFFICER under them.
  if (action !== "CREATE") {
    const target = targetUserId ? getUser(targetUserId) : undefined;
    if (!target || target.managerId !== manager.id) {
      redirect(
        `/hr/cud-requests/new?error=${encodeURIComponent("You can only request changes for officers reporting to you.")}`,
      );
    }
  }

  raiseCUDRequest({
    requestedByUserId: manager.id,
    requestedByRole: "HR_MANAGER",
    action,
    targetUserId,
    targetUserDraft:
      action === "CREATE"
        ? {
            name: readString(formData, "name"),
            email: readString(formData, "email"),
            username: readString(formData, "username"),
            role: "HR_OFFICER",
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

  revalidatePath("/hr/cud-requests");
  redirect("/hr/cud-requests");
}

export async function submitHrReviewAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const officer = requireRole(await getCurrentUser(), ["HR_OFFICER"]);

  const submissions = getChecklistDefinitions("HR").map((def) => ({
    checklistItemId: def.id,
    result: readString(formData, `result-${def.id}`) as "PASS" | "FAIL",
    note: readString(formData, `note-${def.id}`) || undefined,
    loadedVersion: Number(formData.get(`version-${def.id}`) ?? 0),
  }));

  const result = submitReview(requestId, "HR", officer.id, submissions);

  if (result.outcome === "ROUTED_TO_MANAGER" || result.outcome === "NEEDS_INFO") {
    revalidatePath("/hr/queue");
    redirect("/hr/queue");
  }

  revalidatePath(`/hr/review/${requestId}`);
  if (result.staleItemIds && result.staleItemIds.length > 0) {
    redirect(
      `/hr/review/${requestId}?stale=${encodeURIComponent(result.staleItemIds.join(","))}`,
    );
  }
  redirect(`/hr/review/${requestId}`);
}

export async function approveHrReviewAction(requestId: string, formData: FormData): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["HR_MANAGER"]);
  const note = readString(formData, "note") || undefined;
  approveTeamReview(requestId, "HR", manager.id, note);
  revalidatePath("/hr/queue");
  redirect("/hr/queue");
}

export async function requestHrClarificationAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["HR_MANAGER"]);
  const message = readString(formData, "message");
  raiseManagerQuery(requestId, "HR", manager.id, message);
  revalidatePath("/hr/queue");
  redirect("/hr/queue");
}

export async function reopenHrApprovalAction(requestId: string, formData: FormData): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["HR_MANAGER"]);
  const reason = readString(formData, "reason") || undefined;
  reopenTeamApproval(requestId, "HR", manager.id, reason);
  revalidatePath("/hr/queue");
  redirect("/hr/queue");
}

export async function delegateHrInheritedReviewAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["HR_MANAGER"]);
  const newOfficerId = readString(formData, "newOfficerId");
  delegateInheritedReview(requestId, "HR", manager.id, newOfficerId);
  revalidatePath("/hr/queue");
  redirect("/hr/queue");
}

export async function escalateHrInheritedReviewAction(requestId: string): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["HR_MANAGER"]);
  escalateInheritedReviewToAdmin(requestId, "HR", manager.id);
  revalidatePath("/hr/queue");
  redirect("/hr/queue");
}

export async function resubmitHrCUDRequestAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const manager = requireRole(await getCurrentUser(), ["HR_MANAGER"]);
  const reason = readString(formData, "reason") || undefined;

  resubmitCUDRequest(requestId, manager.id, {
    reason,
    targetUserDraft: {
      name: readString(formData, "name") || undefined,
      email: readString(formData, "email") || undefined,
      username: readString(formData, "username") || undefined,
    },
  });

  revalidatePath("/hr/cud-requests");
  redirect("/hr/cud-requests");
}
