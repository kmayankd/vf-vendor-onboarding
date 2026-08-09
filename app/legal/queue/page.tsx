import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getInheritedQueue, getManagerApprovedList, getManagerQueue, getOfficerQueue } from "@/lib/domain/review";
import { getVendor, getRfp, listUsersByRole } from "@/lib/store/index";
import { delegateLegalInheritedReviewAction, escalateLegalInheritedReviewAction } from "@/lib/actions/legal.actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { OnboardingRequest } from "@/lib/types";

function RequestRow({
  request,
  href,
  status,
}: {
  request: OnboardingRequest;
  href: string;
  status: "pending" | "needs-info" | "approved";
}) {
  const vendor = getVendor(request.vendorId);
  const rfp = getRfp(request.rfpId);
  return (
    <Link href={href}>
      <Card className="flex items-center justify-between hover:bg-surface-container-low transition-colors">
        <p className="text-body-md font-body-md font-semibold text-on-surface">
          {vendor?.name} — {rfp?.code}
        </p>
        <StatusBadge status={status} />
      </Card>
    </Link>
  );
}

export default async function LegalQueuePage() {
  const user = await getCurrentUser();
  if (!user) return null;

  if (user.role === "LEGAL_MANAGER") {
    const pending = getManagerQueue(user.id, "LEGAL");
    const approved = getManagerApprovedList(user.id, "LEGAL");
    const inherited = getInheritedQueue(user.id, "LEGAL");
    const activeOfficers = listUsersByRole("LEGAL_OFFICER");

    return (
      <main className="p-xl flex flex-col gap-lg">
        <h1 className="text-h1 font-h1 text-on-surface">Legal Approval Queue</h1>

        {inherited.length > 0 && (
          <section className="flex flex-col gap-md">
            <h2 className="text-h3 font-h3 text-on-surface-variant uppercase">
              Inherited from a deleted officer
            </h2>
            {inherited.map((request) => {
              const vendor = getVendor(request.vendorId);
              const rfp = getRfp(request.rfpId);
              return (
                <Card key={request.id} className="flex flex-col gap-sm">
                  <p className="text-body-md font-body-md font-semibold text-on-surface">
                    {vendor?.name} — {rfp?.code}
                  </p>
                  <div className="flex gap-sm items-center">
                    <form
                      action={delegateLegalInheritedReviewAction.bind(null, request.id)}
                      className="flex gap-sm items-center"
                    >
                      <select
                        name="newOfficerId"
                        required
                        className="border border-outline-variant rounded-md px-sm py-xs text-body-sm font-body-sm"
                      >
                        {activeOfficers.map((officer) => (
                          <option key={officer.id} value={officer.id}>
                            {officer.name}
                          </option>
                        ))}
                      </select>
                      <Button type="submit" variant="secondary">
                        Delegate
                      </Button>
                    </form>
                    <form action={escalateLegalInheritedReviewAction.bind(null, request.id)}>
                      <Button type="submit" variant="danger">
                        Escalate to Admin
                      </Button>
                    </form>
                  </div>
                </Card>
              );
            })}
          </section>
        )}

        <section className="flex flex-col gap-md">
          <h2 className="text-h3 font-h3 text-on-surface-variant uppercase">Pending your decision</h2>
          {pending.length === 0 ? (
            <Card>
              <p className="text-body-sm font-body-sm text-outline text-center py-lg">
                Nothing waiting on you right now.
              </p>
            </Card>
          ) : (
            <div className="flex flex-col gap-md">
              {pending.map((request) => (
                <RequestRow
                  key={request.id}
                  request={request}
                  href={`/legal/approve/${request.id}`}
                  status={request.legalTeam.status === "NEEDS_INFO" ? "needs-info" : "pending"}
                />
              ))}
            </div>
          )}
        </section>
        {approved.length > 0 && (
          <section className="flex flex-col gap-md">
            <h2 className="text-h3 font-h3 text-on-surface-variant uppercase">Approved by you</h2>
            <div className="flex flex-col gap-md">
              {approved.map((request) => (
                <RequestRow
                  key={request.id}
                  request={request}
                  href={`/legal/approve/${request.id}`}
                  status="approved"
                />
              ))}
            </div>
          </section>
        )}
      </main>
    );
  }

  const queue = getOfficerQueue(user.id, "LEGAL");

  return (
    <main className="p-xl flex flex-col gap-lg">
      <h1 className="text-h1 font-h1 text-on-surface">Legal Review Queue</h1>
      {queue.length === 0 ? (
        <Card>
          <p className="text-body-sm font-body-sm text-outline text-center py-lg">
            Nothing waiting on you right now.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-md">
          {queue.map((request) => (
            <RequestRow
              key={request.id}
              request={request}
              href={`/legal/review/${request.id}`}
              status={request.legalTeam.status === "NEEDS_INFO" ? "needs-info" : "pending"}
            />
          ))}
        </div>
      )}
    </main>
  );
}
