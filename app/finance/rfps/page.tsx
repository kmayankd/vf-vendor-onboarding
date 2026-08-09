import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { listOnboardingRequestsForCreator } from "@/lib/domain/onboarding";
import { getRfp, getVendor } from "@/lib/store/index";
import { resubmitFinanceOnboardingRequestAction } from "@/lib/actions/finance.actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FormField } from "@/components/ui/FormField";

const INPUT_CLASS =
  "border border-outline-variant rounded-md px-md py-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-body-md font-body-md bg-surface-bright";

export default async function FinanceRfpsPage() {
  const manager = requireRole(await getCurrentUser(), ["FINANCE_MANAGER"]);
  const requests = listOnboardingRequestsForCreator(manager.id);

  return (
    <main className="p-xl flex flex-col gap-lg">
      <div className="flex items-center justify-between">
        <h1 className="text-h1 font-h1 text-on-surface">My onboarding requests</h1>
        <Link href="/finance/requests/new">
          <Button variant="primary">New request</Button>
        </Link>
      </div>

      {requests.length === 0 ? (
        <Card>
          <p className="text-body-sm font-body-sm text-outline text-center py-lg">
            You haven&apos;t created any onboarding requests yet.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-md">
          {requests.map((request) => {
            const vendor = getVendor(request.vendorId);
            const rfp = getRfp(request.rfpId);
            return (
              <Card key={request.id} className="flex flex-col gap-sm">
                <div className="flex items-center justify-between">
                  <Link
                    href={`/finance/rfps/${request.id}`}
                    className="text-body-md font-body-md font-semibold text-on-surface hover:text-primary"
                  >
                    {vendor?.name} — {rfp?.code}
                  </Link>
                  <StatusBadge
                    status={
                      request.procurementApproval === "APPROVED"
                        ? "approved"
                        : request.procurementApproval === "REVISION_REQUESTED"
                          ? "needs-info"
                          : "pending"
                    }
                  />
                </div>
                {request.procurementApproval === "REVISION_REQUESTED" && (
                  <>
                    {request.procurementDecisionNote && (
                      <p className="text-body-sm font-body-sm text-on-error-container">
                        Procurement said: {request.procurementDecisionNote}
                      </p>
                    )}
                    <form
                      action={resubmitFinanceOnboardingRequestAction.bind(null, request.id)}
                      className="flex flex-col gap-sm border-t border-outline-variant pt-sm"
                    >
                      <FormField label="Budget" htmlFor={`budget-${request.id}`}>
                        <input
                          id={`budget-${request.id}`}
                          name="budget"
                          defaultValue={request.budget}
                          className={INPUT_CLASS}
                        />
                      </FormField>
                      <FormField label="Timeline" htmlFor={`timeline-${request.id}`}>
                        <input
                          id={`timeline-${request.id}`}
                          name="timeline"
                          defaultValue={request.timeline}
                          className={INPUT_CLASS}
                        />
                      </FormField>
                      <FormField label="Scope Overview" htmlFor={`scope-${request.id}`}>
                        <textarea
                          id={`scope-${request.id}`}
                          name="scopeOverview"
                          rows={2}
                          defaultValue={request.scopeOverview}
                          className={INPUT_CLASS}
                        />
                      </FormField>
                      <div className="flex justify-end">
                        <Button type="submit" variant="primary">
                          Revise &amp; resubmit
                        </Button>
                      </div>
                    </form>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
