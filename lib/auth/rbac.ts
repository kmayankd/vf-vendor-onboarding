import { redirect } from "next/navigation";
import type { Role, User } from "@/lib/types";

export const ROLE_HOME_ROUTE: Record<Role, string> = {
  SYSTEM_ADMIN: "/admin",
  PROCUREMENT_MANAGER: "/procurement/approvals",
  FINANCE_MANAGER: "/finance/rfps",
  HR_OFFICER: "/hr/queue",
  HR_MANAGER: "/hr/queue",
  LEGAL_OFFICER: "/legal/queue",
  LEGAL_MANAGER: "/legal/queue",
  SELLER: "/seller",
};

// Called from route-group layouts (the RBAC boundary — see plan's RBAC/Auth
// section). Server Actions re-check this themselves too; never trust the layout
// alone, since a stale client could still POST to an action.
export function requireRole(user: User | undefined, allowed: Role[]): User {
  if (!user) {
    redirect(allowed.includes("SELLER") ? "/seller/login" : "/login");
  }
  if (!allowed.includes(user.role)) {
    redirect(ROLE_HOME_ROUTE[user.role]);
  }
  return user;
}
