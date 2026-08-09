import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { listOnboardingRequests, getVendor, getRfp } from "@/lib/store/index";
import { computeOverallStatus } from "@/lib/domain/onboarding";
import { Card } from "@/components/ui/Card";

export default async function ProcurementRfpsPage() {
  requireRole(await getCurrentUser(), ["PROCUREMENT_MANAGER"]);
  const requests = listOnboardingRequests().sort((a, b) => b.createdAt - a.createdAt);

  return (
    <main className="p-xl flex flex-col gap-lg">
      <h1 className="text-h1 font-h1 text-on-surface">Active RFPs</h1>
      {requests.length === 0 ? (
        <Card>
          <p className="text-body-sm font-body-sm text-outline text-center py-lg">
            No onboarding requests yet.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-md">
          {requests.map((request) => {
            const vendor = getVendor(request.vendorId);
            const rfp = getRfp(request.rfpId);
            return (
              <Link key={request.id} href={`/procurement/rfps/${request.id}`}>
                <Card className="flex items-center justify-between hover:bg-surface-container-low transition-colors">
                  <p className="text-body-md font-body-md font-semibold text-on-surface">
                    {vendor?.name} — {rfp?.code}
                  </p>
                  <p className="text-label-md font-label-md text-on-surface-variant uppercase">
                    {computeOverallStatus(request).replaceAll("_", " ")}
                  </p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
