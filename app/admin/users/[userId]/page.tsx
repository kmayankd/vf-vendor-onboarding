import { notFound } from "next/navigation";
import { getUser, listUsersByRole } from "@/lib/store/index";
import { getUserDependents } from "@/lib/domain/users";
import { deleteUserAction, updateUserAction } from "@/lib/actions/admin.actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";

const INPUT_CLASS =
  "border border-outline-variant rounded-md px-md py-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-body-md font-body-md bg-surface-bright";

const ROLE_LABELS: Record<string, string> = {
  SYSTEM_ADMIN: "System Admin",
  PROCUREMENT_MANAGER: "Procurement Manager",
  FINANCE_MANAGER: "Finance Manager",
  HR_OFFICER: "HR Officer",
  HR_MANAGER: "HR Manager",
  LEGAL_OFFICER: "Legal Officer",
  LEGAL_MANAGER: "Legal Manager",
  SELLER: "Seller",
};

export default async function EditUserPage(props: PageProps<"/admin/users/[userId]">) {
  const { userId } = await props.params;
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  const user = getUser(userId);
  if (!user) notFound();

  const isOfficerRole = user.role === "HR_OFFICER" || user.role === "LEGAL_OFFICER";
  const managers =
    user.role === "HR_OFFICER"
      ? listUsersByRole("HR_MANAGER")
      : user.role === "LEGAL_OFFICER"
        ? listUsersByRole("LEGAL_MANAGER")
        : [];

  const { reportingOfficers, activeRequestCount } = getUserDependents(userId);
  // Decision #11/#16 — an officer's active review involvement cascades to
  // their manager on delete rather than blocking it; only a manager's own
  // dependents (reports or active requests) block deletion (Decision #21).
  const hasDependents = reportingOfficers.length > 0 || (!isOfficerRole && activeRequestCount > 0);

  return (
    <main className="p-xl flex justify-center">
      <Card className="w-full max-w-[36rem] flex flex-col gap-md">
        <div>
          <h1 className="text-h1 font-h1 text-on-surface">{user.name}</h1>
          <p className="text-label-md font-label-md text-on-surface-variant uppercase mt-xs">
            {ROLE_LABELS[user.role]} — role is fixed after creation
          </p>
        </div>

        {error && (
          <p className="text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
            {error}
          </p>
        )}

        <form action={updateUserAction.bind(null, user.id)} className="flex flex-col gap-md">
          <FormField label="Name" htmlFor="name">
            <input id="name" name="name" defaultValue={user.name} required className={INPUT_CLASS} />
          </FormField>
          <FormField label="Email" htmlFor="email">
            <input
              id="email"
              name="email"
              type="email"
              defaultValue={user.email}
              required
              className={INPUT_CLASS}
            />
          </FormField>
          <FormField label="Username" htmlFor="username">
            <input
              id="username"
              name="username"
              defaultValue={user.username}
              required
              className={INPUT_CLASS}
            />
          </FormField>
          {isOfficerRole && (
            <FormField label="Reports to" htmlFor="managerId">
              <select
                id="managerId"
                name="managerId"
                defaultValue={user.managerId ?? ""}
                className={INPUT_CLASS}
              >
                <option value="">— None —</option>
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </FormField>
          )}
          <div className="flex justify-end gap-md pt-sm">
            <Button type="submit" variant="primary">
              Save changes
            </Button>
          </div>
        </form>

        <div className="border-t border-outline-variant pt-md flex flex-col gap-sm">
          <h2 className="text-h3 font-h3 text-on-surface">Delete user</h2>
          {hasDependents ? (
            <p className="text-body-sm font-body-sm text-on-surface-variant">
              {reportingOfficers.length > 0 &&
                `${reportingOfficers.length} officer(s) report to this user (${reportingOfficers
                  .map((o) => o.name)
                  .join(", ")}). `}
              {activeRequestCount > 0 &&
                `Involved in ${activeRequestCount} onboarding request(s). `}
              Reassign or resolve these before deleting.
            </p>
          ) : (
            <>
              {isOfficerRole && activeRequestCount > 0 && (
                <p className="text-body-sm font-body-sm text-on-surface-variant">
                  Involved in {activeRequestCount} onboarding request(s) — deleting will hand these
                  to {user.managerId ? "their manager" : "no one (no manager set)"} to delegate or escalate.
                </p>
              )}
              <form action={deleteUserAction.bind(null, user.id)}>
                <Button type="submit" variant="danger">
                  Delete {user.name}
                </Button>
              </form>
            </>
          )}
        </div>
      </Card>
    </main>
  );
}
