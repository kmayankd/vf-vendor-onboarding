import { getCurrentSeller } from "@/lib/auth/session";
import { listOnboardingRequestsForSeller } from "@/lib/domain/onboarding";
import { getRfp } from "@/lib/store/index";
import { SellerPortal } from "@/components/domain/SellerPortal";
import { Card } from "@/components/ui/Card";
import Link from "next/link";

export default async function SellerPortalPage(props: PageProps<"/seller">) {
  const seller = await getCurrentSeller();
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;
  const requestedId =
    typeof searchParams.requestId === "string" ? searchParams.requestId : undefined;

  const requests = seller ? listOnboardingRequestsForSeller(seller.id) : [];

  if (requests.length === 0) {
    return (
      <main className="p-xl">
        <Card>
          <p className="text-body-sm font-body-sm text-outline text-center py-lg">
            No onboarding requests yet.
          </p>
        </Card>
      </main>
    );
  }

  const selected = requestedId
    ? requests.find((r) => r.id === requestedId)
    : requests[0];

  return (
    <main className="p-xl flex flex-col gap-lg">
      {error && (
        <p className="text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
          {error}
        </p>
      )}

      {requests.length > 1 && (
        <div className="flex gap-sm flex-wrap">
          {requests.map((r) => {
            const rfp = getRfp(r.rfpId);
            return (
              <Link
                key={r.id}
                href={`/seller?requestId=${r.id}`}
                className={`px-md py-sm rounded-md text-label-md font-label-md border ${
                  selected?.id === r.id
                    ? "bg-primary text-on-primary border-primary"
                    : "border-outline-variant text-on-surface-variant"
                }`}
              >
                {rfp?.code}
              </Link>
            );
          })}
        </div>
      )}

      {selected ? (
        <SellerPortal request={selected} />
      ) : (
        <Card>
          <p className="text-body-sm font-body-sm text-outline text-center py-lg">
            Request not found.
          </p>
        </Card>
      )}
    </main>
  );
}
