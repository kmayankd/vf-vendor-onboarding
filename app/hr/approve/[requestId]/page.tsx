import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { getOnboardingRequest } from "@/lib/store/index";
import {
  approveHrReviewAction,
  reopenHrApprovalAction,
  requestHrClarificationAction,
} from "@/lib/actions/hr.actions";
import { ManagerApprovalWorkspace } from "@/components/domain/ManagerApprovalWorkspace";
import { Card } from "@/components/ui/Card";

export default async function HrApprovePage(props: PageProps<"/hr/approve/[requestId]">) {
  const manager = requireRole(await getCurrentUser(), ["HR_MANAGER"]);
  const { requestId } = await props.params;

  const request = getOnboardingRequest(requestId);
  if (!request) notFound();

  const isOwner =
    request.hrTeam.currentOwnerId === manager.id ||
    (request.hrTeam.status === "APPROVED" && request.hrTeam.approvedByUserId === manager.id);
  if (!isOwner) {
    return (
      <main className="p-xl">
        <Card>
          <p className="text-body-sm font-body-sm text-on-error-container">
            This approval isn&apos;t assigned to you.
          </p>
        </Card>
      </main>
    );
  }

  return (
    <ManagerApprovalWorkspace
      request={request}
      team="HR"
      approveAction={approveHrReviewAction}
      requestClarificationAction={requestHrClarificationAction}
      reopenAction={reopenHrApprovalAction}
    />
  );
}
