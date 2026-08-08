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
