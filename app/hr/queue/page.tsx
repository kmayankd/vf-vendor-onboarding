import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getManagerApprovedList, getManagerQueue, getOfficerQueue } from "@/lib/domain/review";
import { getVendor, getRfp } from "@/lib/store/index";
import { Card } from "@/components/ui/Card";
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

export default async function HrQueuePage() {
  const user = await getCurrentUser();
  if (!user) return null;

  if (user.role === "HR_MANAGER") {
    const pending = getManagerQueue(user.id, "HR");
    const approved = getManagerApprovedList(user.id, "HR");
    return (
      <main className="p-xl flex flex-col gap-lg">
        <h1 className="text-h1 font-h1 text-on-surface">HR Approval Queue</h1>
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
                  href={`/hr/approve/${request.id}`}
                  status={request.hrTeam.status === "NEEDS_INFO" ? "needs-info" : "pending"}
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
                  href={`/hr/approve/${request.id}`}
                  status="approved"
                />
              ))}
            </div>
          </section>
        )}
      </main>
    );
  }

  const queue = getOfficerQueue(user.id, "HR");

  return (
    <main className="p-xl flex flex-col gap-lg">
      <h1 className="text-h1 font-h1 text-on-surface">HR Review Queue</h1>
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
              href={`/hr/review/${request.id}`}
              status={request.hrTeam.status === "NEEDS_INFO" ? "needs-info" : "pending"}
            />
          ))}
        </div>
      )}
    </main>
  );
}
