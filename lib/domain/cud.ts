import { getCUDRequest, listCUDRequests, nextId, saveCUDRequest } from "@/lib/store/index";
import { now } from "@/lib/clock";
import { createUser, deleteUser, updateUser, type UserUpdateInput } from "@/lib/domain/users";
import { logAudit } from "@/lib/domain/audit";
import type { CUDRequest, User } from "@/lib/types";

type Draft = Partial<Pick<User, "name" | "email" | "username" | "role" | "managerId">>;

export function listCUDRequestsForManager(requestedByUserId: string): CUDRequest[] {
  return listCUDRequests()
    .filter((r) => r.requestedByUserId === requestedByUserId)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function listPendingCUDRequests(): CUDRequest[] {
  return listCUDRequests()
    .filter((r) => r.status === "PENDING")
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function raiseCUDRequest(input: {
  requestedByUserId: string;
  requestedByRole: "HR_MANAGER" | "LEGAL_MANAGER";
  action: CUDRequest["action"];
  targetUserId?: string;
  targetUserDraft?: Draft;
  reason?: string;
}): CUDRequest {
  const request: CUDRequest = {
    id: nextId("cud"),
    requestedByUserId: input.requestedByUserId,
    requestedByRole: input.requestedByRole,
    action: input.action,
    targetUserId: input.targetUserId,
    targetUserDraft: input.targetUserDraft,
    status: "PENDING",
    reason: input.reason,
    createdAt: now(),
  };
  saveCUDRequest(request);
  return request;
}

export function approveCUDRequest(
  id: string,
  adminUserId: string,
): { success: boolean; error?: string } {
  const request = getCUDRequest(id);
  if (!request) return { success: false, error: "Request not found." };
  if (request.status !== "PENDING") {
    return { success: false, error: "Request has already been decided." };
  }

  let error: string | undefined;
  if (request.action === "CREATE") {
    const draft = request.targetUserDraft;
    if (!draft?.name || !draft.email || !draft.username || !draft.role) {
      return { success: false, error: "Incomplete draft — cannot create user." };
    }
    error = createUser({
      name: draft.name,
      email: draft.email,
      username: draft.username,
      role: draft.role,
      managerId: draft.managerId,
    }).error;
  } else if (request.action === "UPDATE") {
    if (!request.targetUserId) return { success: false, error: "Missing target user." };
    const patch: UserUpdateInput = request.targetUserDraft ?? {};
    error = updateUser(request.targetUserId, patch).error;
  } else if (request.action === "DELETE") {
    if (!request.targetUserId) return { success: false, error: "Missing target user." };
    const result = deleteUser(request.targetUserId);
    error = result.error;
  }

  if (error) return { success: false, error };

  request.status = "APPROVED";
  request.decidedAt = now();
  request.decidedByUserId = adminUserId;
  saveCUDRequest(request);
  logAudit({
    entityType: "CUD_REQUEST",
    entityId: id,
    action: "CUD_APPROVED",
    actorUserId: adminUserId,
    details: { cudAction: request.action, targetUserId: request.targetUserId },
  });
  return { success: true };
}

export function rejectCUDRequest(
  id: string,
  adminUserId: string,
  rejectionNote?: string,
): { success: boolean; error?: string } {
  const request = getCUDRequest(id);
  if (!request) return { success: false, error: "Request not found." };
  if (request.status !== "PENDING") {
    return { success: false, error: "Request has already been decided." };
  }
  request.status = "REJECTED";
  request.decidedAt = now();
  request.decidedByUserId = adminUserId;
  request.rejectionNote = rejectionNote;
  saveCUDRequest(request);
  logAudit({
    entityType: "CUD_REQUEST",
    entityId: id,
    action: "CUD_REJECTED",
    actorUserId: adminUserId,
    details: { cudAction: request.action, targetUserId: request.targetUserId, rejectionNote },
  });
  return { success: true };
}

// Manager revises a rejected request's draft/reason and resubmits — same record,
// flipped back to PENDING rather than creating a new one.
export function resubmitCUDRequest(
  id: string,
  requestedByUserId: string,
  updates: { targetUserDraft?: Draft; reason?: string },
): { success: boolean; error?: string } {
  const request = getCUDRequest(id);
  if (!request) return { success: false, error: "Request not found." };
  if (request.requestedByUserId !== requestedByUserId) {
    return { success: false, error: "You can only resubmit your own requests." };
  }
  if (request.status !== "REJECTED") {
    return { success: false, error: "Only rejected requests can be resubmitted." };
  }
  request.targetUserDraft = { ...request.targetUserDraft, ...updates.targetUserDraft };
  if (updates.reason !== undefined) request.reason = updates.reason;
  request.status = "PENDING";
  request.decidedAt = undefined;
  request.decidedByUserId = undefined;
  request.rejectionNote = undefined;
  saveCUDRequest(request);
  return { success: true };
}
