import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { getOnboardingRequest } from "@/lib/store/index";
import {
  approveLegalReviewAction,
  reopenLegalApprovalAction,
  requestLegalClarificationAction,
} from "@/lib/actions/legal.actions";
import { ManagerApprovalWorkspace } from "@/components/domain/ManagerApprovalWorkspace";
import { Card } from "@/components/ui/Card";

export default async function LegalApprovePage(props: PageProps<"/legal/approve/[requestId]">) {
  const manager = requireRole(await getCurrentUser(), ["LEGAL_MANAGER"]);
  const { requestId } = await props.params;

  const request = getOnboardingRequest(requestId);
  if (!request) notFound();

  const isOwner =
    request.legalTeam.currentOwnerId === manager.id ||
    (request.legalTeam.status === "APPROVED" && request.legalTeam.approvedByUserId === manager.id);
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
      team="LEGAL"
      approveAction={approveLegalReviewAction}
      requestClarificationAction={requestLegalClarificationAction}
      reopenAction={reopenLegalApprovalAction}
    />
  );
}
