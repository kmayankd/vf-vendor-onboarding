"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { createUser, deleteUser, updateUser } from "@/lib/domain/users";
import { approveCUDRequest, rejectCUDRequest } from "@/lib/domain/cud";
import { reassignEscalatedReviewToOfficer } from "@/lib/domain/review";
import type { Role } from "@/lib/types";

function readString(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function createUserAction(formData: FormData): Promise<void> {
  requireRole(await getCurrentUser(), ["SYSTEM_ADMIN"]);

  const role = readString(formData, "role") as Role;
  const managerId = readString(formData, "managerId");
  const isOfficerRole = role === "HR_OFFICER" || role === "LEGAL_OFFICER";

  const { error } = createUser({
    name: readString(formData, "name"),
    email: readString(formData, "email"),
    username: readString(formData, "username"),
    role,
    managerId: isOfficerRole && managerId ? managerId : undefined,
  });

  if (error) {
    redirect(`/admin/users/new?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/admin/users");
  redirect("/admin/users");
}

export async function updateUserAction(
  userId: string,
  formData: FormData,
): Promise<void> {
  requireRole(await getCurrentUser(), ["SYSTEM_ADMIN"]);

  const managerId = readString(formData, "managerId");
  const { error } = updateUser(userId, {
    name: readString(formData, "name"),
    email: readString(formData, "email"),
    username: readString(formData, "username"),
    managerId: managerId || undefined,
  });

  if (error) {
    redirect(`/admin/users/${userId}?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  redirect("/admin/users");
}

export async function deleteUserAction(userId: string): Promise<void> {
  requireRole(await getCurrentUser(), ["SYSTEM_ADMIN"]);

  const { error } = deleteUser(userId);
  if (error) {
    redirect(`/admin/users/${userId}?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/admin/users");
  redirect("/admin/users");
}

export async function approveCUDRequestAction(requestId: string): Promise<void> {
  const admin = requireRole(await getCurrentUser(), ["SYSTEM_ADMIN"]);
  const { error } = approveCUDRequest(requestId, admin.id);
  if (error) {
    redirect(`/admin/cud-requests?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/admin/cud-requests");
  revalidatePath("/admin/users");
  redirect("/admin/cud-requests");
}

export async function rejectCUDRequestAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const admin = requireRole(await getCurrentUser(), ["SYSTEM_ADMIN"]);
  const rejectionNote = readString(formData, "rejectionNote") || undefined;
  const { error } = rejectCUDRequest(requestId, admin.id, rejectionNote);
  if (error) {
    redirect(`/admin/cud-requests?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/admin/cud-requests");
  redirect("/admin/cud-requests");
}

export async function reassignEscalatedReviewAction(
  requestId: string,
  formData: FormData,
): Promise<void> {
  const admin = requireRole(await getCurrentUser(), ["SYSTEM_ADMIN"]);
  const newOfficerId = readString(formData, "newOfficerId");
  const { error } = reassignEscalatedReviewToOfficer(requestId, admin.id, newOfficerId);
  if (error) {
    redirect(`/admin/escalations?error=${encodeURIComponent(error)}`);
  }
  revalidatePath("/admin/escalations");
  redirect("/admin/escalations");
}
