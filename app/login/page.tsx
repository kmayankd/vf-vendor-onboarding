import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { listUsers } from "@/lib/store/index";
import { loginAsInternalUser } from "@/lib/auth/session";
import type { Role } from "@/lib/types";

const ROLE_LABELS: Record<Role, string> = {
  SYSTEM_ADMIN: "System Admin",
  PROCUREMENT_MANAGER: "Procurement Manager",
  FINANCE_MANAGER: "Finance Manager",
  HR_OFFICER: "HR Officer",
  HR_MANAGER: "HR Manager",
  LEGAL_OFFICER: "Legal Officer",
  LEGAL_MANAGER: "Legal Manager",
  SELLER: "Seller",
};

const INTERNAL_ROLE_ORDER: Role[] = [
  "SYSTEM_ADMIN",
  "PROCUREMENT_MANAGER",
  "FINANCE_MANAGER",
  "HR_MANAGER",
  "HR_OFFICER",
  "LEGAL_MANAGER",
  "LEGAL_OFFICER",
];

export default function LoginPage() {
  const users = listUsers();

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-xl">
      <Card className="w-full max-w-[42rem] flex flex-col gap-lg">
        <div>
          <h1 className="text-h1 font-h1 text-on-surface">VF — Internal sign in</h1>
          <p className="text-body-md font-body-md text-on-surface-variant mt-xs">
            Prototype login — no passwords. Pick who you&apos;re signing in as.
            Sellers use the separate <span className="font-semibold">/seller/login</span> page.
          </p>
        </div>

        <div className="flex flex-col gap-md">
          {INTERNAL_ROLE_ORDER.map((role) => {
            const usersForRole = users.filter((u) => u.role === role);
            if (usersForRole.length === 0) return null;
            return (
              <div key={role} className="flex flex-col gap-sm">
                <h2 className="text-label-md font-label-md text-on-surface-variant uppercase">
                  {ROLE_LABELS[role]}
                </h2>
                <div className="flex flex-wrap gap-sm">
                  {usersForRole.map((user) => (
                    <form key={user.id} action={loginAsInternalUser.bind(null, user.id)}>
                      <Button type="submit" variant="secondary">
                        Log in as {user.name}
                      </Button>
                    </form>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </main>
  );
}
