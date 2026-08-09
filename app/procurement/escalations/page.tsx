import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { listEscalatedRequests } from "@/lib/domain/onboarding";
import { getEscalationQuery } from "@/lib/domain/reminders";
import { getVendor, getRfp } from "@/lib/store/index";
import {
  rejectForNoResponseAction,
  resolveDuplicateConflictAction,
  seedDuplicateConflictScenarioAction,
} from "@/lib/actions/procurement.actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import type { EscalationFlag, OnboardingRequest } from "@/lib/types";

function labelFor(type: EscalationFlag["type"]): string {
  if (type === "SELLER_LOGIN_TIMEOUT") return "Vendor never logged in";
  if (type === "QUERY_TIMEOUT") return "Vendor never responded to a query";
  return "Duplicate active request conflict";
}

export default async function ProcurementEscalationsPage(
  props: PageProps<"/procurement/escalations">,
) {
  requireRole(await getCurrentUser(), ["PROCUREMENT_MANAGER"]);
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  const escalated = listEscalatedRequests();
  const duplicateGroups = new Map<string, OnboardingRequest[]>();
  const other: OnboardingRequest[] = [];

  for (const request of escalated) {
    if (request.escalation?.type === "DUPLICATE_ACTIVE_CONFLICT") {
      const key = `${request.vendorId}::${request.rfpId}`;
      const list = duplicateGroups.get(key) ?? [];
      list.push(request);
      duplicateGroups.set(key, list);
    } else {
      other.push(request);
    }
  }

  return (
    <main className="p-xl flex flex-col gap-lg">
      <div className="flex items-center justify-between">
        <h1 className="text-h1 font-h1 text-on-surface">Escalations</h1>
        <form action={seedDuplicateConflictScenarioAction}>
          <Button type="submit" variant="secondary">
            Demo: seed duplicate-conflict scenario
          </Button>
        </form>
      </div>

      {error && (
        <p className="text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
          {error}
        </p>
      )}

      <section className="flex flex-col gap-md">
        <h2 className="text-h3 font-h3 text-on-surface-variant uppercase">No response</h2>
        {other.length === 0 ? (
          <Card>
            <p className="text-body-sm font-body-sm text-outline text-center py-lg">
              Nothing escalated.
            </p>
          </Card>
        ) : (
          other.map((request) => {
            const vendor = getVendor(request.vendorId);
            const rfp = getRfp(request.rfpId);
            const query = getEscalationQuery(request.id, request.escalation?.relatedQueryId);
            return (
              <Card key={request.id} className="flex items-center justify-between">
                <div>
                  <p className="text-body-md font-body-md font-semibold text-on-surface">
                    {vendor?.name} — {rfp?.code}
                  </p>
                  <p className="text-body-sm font-body-sm text-on-surface-variant">
                    {labelFor(request.escalation!.type)}
                    {query ? ` (${query.team})` : ""}
                  </p>
                </div>
                <form action={rejectForNoResponseAction.bind(null, request.id)}>
                  <Button type="submit" variant="danger">
                    Reject — No Response
                  </Button>
                </form>
              </Card>
            );
          })
        )}
      </section>

      {duplicateGroups.size > 0 && (
        <section className="flex flex-col gap-md">
          <h2 className="text-h3 font-h3 text-on-surface-variant uppercase">Duplicate active conflicts</h2>
          {Array.from(duplicateGroups.entries()).map(([key, group]) => {
            const vendor = getVendor(group[0].vendorId);
            const rfp = getRfp(group[0].rfpId);
            return (
              <Card key={key} className="flex flex-col gap-sm">
                <p className="text-body-md font-body-md font-semibold text-on-surface">
                  {vendor?.name} — {rfp?.code}: {group.length} active requests conflict
                </p>
                <div className="flex flex-col gap-sm">
                  {group.map((request) => (
                    <div
                      key={request.id}
                      className="flex items-center justify-between border border-outline-variant rounded-lg p-sm"
                    >
                      <p className="text-body-sm font-body-sm text-on-surface-variant">
                        {request.id} — created {new Date(request.createdAt).toLocaleString()}
                      </p>
                      <form action={resolveDuplicateConflictAction.bind(null, request.id)}>
                        <Button type="submit" variant="danger">
                          Close this request
                        </Button>
                      </form>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </section>
      )}
    </main>
  );
}
