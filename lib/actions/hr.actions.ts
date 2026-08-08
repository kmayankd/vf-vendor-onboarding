"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { getUser } from "@/lib/store/index";
import { raiseCUDRequest, resubmitCUDRequest } from "@/lib/domain/cud";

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
