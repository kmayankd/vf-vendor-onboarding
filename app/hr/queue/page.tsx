import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getOfficerQueue } from "@/lib/domain/review";
import { getVendor, getRfp } from "@/lib/store/index";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function HrQueuePage() {
  const user = await getCurrentUser();
  if (!user) return null;

  if (user.role === "HR_MANAGER") {
    return (
      <main className="p-xl">
        <p className="text-body-md font-body-md text-on-surface-variant">
          Manager approval queue lands in PR10.
        </p>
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
          {queue.map((request) => {
            const vendor = getVendor(request.vendorId);
            const rfp = getRfp(request.rfpId);
            return (
              <Link key={request.id} href={`/hr/review/${request.id}`}>
                <Card className="flex items-center justify-between hover:bg-surface-container-low transition-colors">
                  <p className="text-body-md font-body-md font-semibold text-on-surface">
                    {vendor?.name} — {rfp?.code}
                  </p>
                  <StatusBadge
                    status={request.hrTeam.status === "NEEDS_INFO" ? "needs-info" : "pending"}
                  />
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
