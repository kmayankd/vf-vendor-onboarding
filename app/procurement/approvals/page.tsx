import Link from "next/link";
import { listPendingProcurementApprovals } from "@/lib/domain/onboarding";
import { listOnboardingRequests, getVendor, getRfp, getUser } from "@/lib/store/index";
import {
  approveOnboardingRequestAction,
  rejectOnboardingRequestAction,
} from "@/lib/actions/procurement.actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function ProcurementApprovalsPage(
  props: PageProps<"/procurement/approvals">,
) {
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  const pending = listPendingProcurementApprovals();
  const decided = listOnboardingRequests()
    .filter((r) => r.procurementApproval !== "PENDING")
    .sort((a, b) => (b.procurementDecidedAt ?? 0) - (a.procurementDecidedAt ?? 0))
    .slice(0, 10);

  return (
    <main className="p-xl flex flex-col gap-lg">
      <div className="flex items-center justify-between">
        <h1 className="text-h1 font-h1 text-on-surface">Approvals</h1>
        <Link href="/procurement/requests/new">
          <Button variant="secondary">Create request directly</Button>
        </Link>
      </div>

      {error && (
        <p className="text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
          {error}
        </p>
      )}

      <section className="flex flex-col gap-md">
        <h2 className="text-h3 font-h3 text-on-surface-variant uppercase">Pending your approval</h2>
        {pending.length === 0 ? (
          <Card>
            <p className="text-body-sm font-body-sm text-outline text-center py-lg">
              Nothing pending.
            </p>
          </Card>
        ) : (
          pending.map((request) => {
            const vendor = getVendor(request.vendorId);
            const rfp = getRfp(request.rfpId);
            return (
              <Card key={request.id} className="flex flex-col gap-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-body-md font-body-md font-semibold text-on-surface">
                      {vendor?.name} — {rfp?.code}
                    </p>
                    <p className="text-body-sm font-body-sm text-on-surface-variant">
                      {[request.budget, request.timeline].filter(Boolean).join(" • ")}
                    </p>
                  </div>
                  <StatusBadge status="pending" />
                </div>
                {request.scopeOverview && (
                  <p className="text-body-sm font-body-sm text-on-surface-variant">
                    {request.scopeOverview}
                  </p>
                )}
                <div className="flex gap-md justify-end">
                  <form
                    action={rejectOnboardingRequestAction.bind(null, request.id)}
                    className="flex gap-sm items-center"
                  >
                    <input
                      type="text"
                      name="note"
                      placeholder="Reason for revision (optional)"
                      className="border border-outline-variant rounded-md px-sm py-xs text-body-sm font-body-sm"
                    />
                    <Button type="submit" variant="secondary">
                      Reject
                    </Button>
                  </form>
                  <form action={approveOnboardingRequestAction.bind(null, request.id)}>
                    <Button type="submit" variant="primary">
                      Approve
                    </Button>
                  </form>
                </div>
              </Card>
            );
          })
        )}
      </section>

      {decided.length > 0 && (
        <section className="flex flex-col gap-md">
          <h2 className="text-h3 font-h3 text-on-surface-variant uppercase">Recently decided</h2>
          {decided.map((request) => {
            const vendor = getVendor(request.vendorId);
            const rfp = getRfp(request.rfpId);
            const lead = request.procurementDecidedByUserId
              ? getUser(request.procurementDecidedByUserId)
              : undefined;
            return (
              <Card key={request.id} className="flex items-center justify-between">
                <div>
                  <p className="text-body-md font-body-md text-on-surface">
                    {vendor?.name} — {rfp?.code}
                  </p>
                  <p className="text-body-sm font-body-sm text-on-surface-variant">
                    Procurement Lead: {lead?.name ?? "Pending assignment"}
                  </p>
                  {request.inviteSentAt && (
                    <p className="text-body-sm font-body-sm text-on-surface-variant">
                      Invitation sent to {vendor?.contactEmail}
                      {request.sellerLoggedInAt ? " — seller has logged in." : " — not yet logged in."}
                    </p>
                  )}
                </div>
                <StatusBadge
                  status={
                    request.procurementApproval === "APPROVED" ? "approved" : "needs-info"
                  }
                />
              </Card>
            );
          })}
        </section>
      )}
    </main>
  );
}
