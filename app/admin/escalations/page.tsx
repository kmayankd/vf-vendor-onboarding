import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { listAdminEscalatedItems } from "@/lib/domain/review";
import { listUsersByRole } from "@/lib/store/index";
import { reassignEscalatedReviewAction } from "@/lib/actions/admin.actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default async function AdminEscalationsPage(props: PageProps<"/admin/escalations">) {
  requireRole(await getCurrentUser(), ["SYSTEM_ADMIN"]);
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  const items = listAdminEscalatedItems();

  return (
    <main className="p-xl flex flex-col gap-lg">
      <div>
        <h1 className="text-h1 font-h1 text-on-surface">Escalations</h1>
        <p className="text-body-sm font-body-sm text-on-surface-variant">
          Reassign-only (Decision #7) — no document or vendor detail, consistent with Admin
          having no access to the onboarding flow itself.
        </p>
      </div>

      {error && (
        <p className="text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <Card>
          <p className="text-body-sm font-body-sm text-outline text-center py-lg">
            Nothing escalated.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-md">
          {items.map(({ request, team }) => {
            const officers = listUsersByRole(team === "HR" ? "HR_OFFICER" : "LEGAL_OFFICER");
            return (
              <Card key={request.id} className="flex items-center justify-between">
                <p className="text-body-md font-body-md font-semibold text-on-surface">
                  {team} item pending reassignment — 1 request
                </p>
                <form action={reassignEscalatedReviewAction.bind(null, request.id)} className="flex gap-sm items-center">
                  <select
                    name="newOfficerId"
                    required
                    className="border border-outline-variant rounded-md px-sm py-xs text-body-sm font-body-sm"
                  >
                    {officers.map((officer) => (
                      <option key={officer.id} value={officer.id}>
                        {officer.name}
                      </option>
                    ))}
                  </select>
                  <Button type="submit" variant="primary">
                    Reassign
                  </Button>
                </form>
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
