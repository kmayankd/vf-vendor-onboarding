import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { listCUDRequestsForManager } from "@/lib/domain/cud";
import { resubmitLegalCUDRequestAction } from "@/lib/actions/legal.actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FormField } from "@/components/ui/FormField";
import type { CUDRequest } from "@/lib/types";

const STATUS_MAP: Record<CUDRequest["status"], "pending" | "approved" | "rejected"> = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
};

const INPUT_CLASS =
  "border border-outline-variant rounded-md px-md py-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-body-md font-body-md bg-surface-bright";

export default async function LegalCUDRequestsPage() {
  const manager = requireRole(await getCurrentUser(), ["LEGAL_MANAGER"]);
  const requests = listCUDRequestsForManager(manager.id);

  return (
    <main className="p-xl flex flex-col gap-lg">
      <div className="flex items-center justify-between">
        <h1 className="text-h1 font-h1 text-on-surface">My CUD requests</h1>
        <Link href="/legal/cud-requests/new">
          <Button variant="primary">New request</Button>
        </Link>
      </div>

      {requests.length === 0 ? (
        <Card>
          <p className="text-body-sm font-body-sm text-outline text-center py-lg">
            You haven&apos;t raised any CUD requests yet.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-md">
          {requests.map((request) => (
            <Card key={request.id} className="flex flex-col gap-sm">
              <div className="flex items-center justify-between">
                <p className="text-body-md font-body-md font-semibold text-on-surface">
                  {request.action} — {request.targetUserDraft?.name ?? request.targetUserId}
                </p>
                <StatusBadge status={STATUS_MAP[request.status]} />
              </div>
              {request.status === "REJECTED" && (
                <>
                  {request.rejectionNote && (
                    <p className="text-body-sm font-body-sm text-on-error-container">
                      Admin said: {request.rejectionNote}
                    </p>
                  )}
                  <form
                    action={resubmitLegalCUDRequestAction.bind(null, request.id)}
                    className="flex flex-col gap-sm border-t border-outline-variant pt-sm"
                  >
                    <FormField label="Revised name" htmlFor={`name-${request.id}`}>
                      <input
                        id={`name-${request.id}`}
                        name="name"
                        defaultValue={request.targetUserDraft?.name}
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label="Revised email" htmlFor={`email-${request.id}`}>
                      <input
                        id={`email-${request.id}`}
                        name="email"
                        type="email"
                        defaultValue={request.targetUserDraft?.email}
                        className={INPUT_CLASS}
                      />
                    </FormField>
                    <FormField label="Revised username" htmlFor={`username-${request.id}`}>
                      <input
                        id={`username-${request.id}`}
                        name="username"
                        defaultValue={request.targetUserDraft?.username}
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
          ))}
        </div>
      )}
    </main>
  );
}
