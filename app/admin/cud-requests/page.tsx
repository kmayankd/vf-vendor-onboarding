import { listCUDRequests, getUser } from "@/lib/store/index";
import { approveCUDRequestAction, rejectCUDRequestAction } from "@/lib/actions/admin.actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { CUDRequest } from "@/lib/types";

const STATUS_MAP: Record<CUDRequest["status"], "pending" | "approved" | "rejected"> = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
};

function describe(request: CUDRequest): string {
  if (request.action === "CREATE") {
    return `Create ${request.targetUserDraft?.role ?? ""} — ${request.targetUserDraft?.name ?? "?"}`;
  }
  const target = request.targetUserId ? getUser(request.targetUserId) : undefined;
  return `${request.action === "UPDATE" ? "Update" : "Delete"} — ${target?.name ?? "unknown user"}`;
}

export default async function AdminCUDRequestsPage(
  props: PageProps<"/admin/cud-requests">,
) {
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  const requests = listCUDRequests().sort((a, b) => b.createdAt - a.createdAt);

  return (
    <main className="p-xl flex flex-col gap-lg">
      <h1 className="text-h1 font-h1 text-on-surface">CUD requests</h1>

      {error && (
        <p className="text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
          {error}
        </p>
      )}

      {requests.length === 0 ? (
        <Card>
          <p className="text-body-sm font-body-sm text-outline text-center py-lg">
            No CUD requests yet.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-md">
          {requests.map((request) => {
            const requestedBy = getUser(request.requestedByUserId);
            return (
              <Card key={request.id} className="flex flex-col gap-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-body-md font-body-md font-semibold text-on-surface">
                      {describe(request)}
                    </p>
                    <p className="text-body-sm font-body-sm text-on-surface-variant">
                      Requested by {requestedBy?.name} ({request.requestedByRole})
                      {request.reason ? ` — ${request.reason}` : ""}
                    </p>
                  </div>
                  <StatusBadge status={STATUS_MAP[request.status]} />
                </div>
                {request.status === "PENDING" && (
                  <div className="flex gap-md justify-end">
                    <form action={rejectCUDRequestAction.bind(null, request.id)} className="flex gap-sm items-center">
                      <input
                        type="text"
                        name="rejectionNote"
                        placeholder="Reason for rejection (optional)"
                        className="border border-outline-variant rounded-md px-sm py-xs text-body-sm font-body-sm"
                      />
                      <Button type="submit" variant="secondary">
                        Reject
                      </Button>
                    </form>
                    <form action={approveCUDRequestAction.bind(null, request.id)}>
                      <Button type="submit" variant="primary">
                        Approve
                      </Button>
                    </form>
                  </div>
                )}
                {request.status === "REJECTED" && request.rejectionNote && (
                  <p className="text-body-sm font-body-sm text-on-error-container">
                    Rejection note: {request.rejectionNote}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </main>
  );
}
