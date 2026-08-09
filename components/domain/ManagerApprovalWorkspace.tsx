import { getChecklistDefinitions } from "@/lib/domain/review";
import { getRfp, getUser, getVendor, listDocumentsForRequest } from "@/lib/store/index";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DocumentCard } from "@/components/ui/DocumentCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { OnboardingRequest, Team } from "@/lib/types";

interface ManagerApprovalWorkspaceProps {
  request: OnboardingRequest;
  team: Team;
  approveAction: (requestId: string, formData: FormData) => Promise<void>;
  requestClarificationAction: (requestId: string, formData: FormData) => Promise<void>;
  reopenAction: (requestId: string, formData: FormData) => Promise<void>;
}

export function ManagerApprovalWorkspace({
  request,
  team,
  approveAction,
  requestClarificationAction,
  reopenAction,
}: ManagerApprovalWorkspaceProps) {
  const teamReview = team === "HR" ? request.hrTeam : request.legalTeam;
  const vendor = getVendor(request.vendorId);
  const rfp = getRfp(request.rfpId);
  const definitions = getChecklistDefinitions(team);
  const docs = listDocumentsForRequest(request.id, team);
  const isApproved = teamReview.status === "APPROVED";
  const approver = teamReview.approvedByUserId ? getUser(teamReview.approvedByUserId) : undefined;

  return (
    <main className="p-xl flex justify-center">
      <div className="w-full max-w-[52rem] flex flex-col gap-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-h1 font-h1 text-on-surface">
              {vendor?.name} — {rfp?.code}
            </h1>
            <p className="text-body-sm font-body-sm text-on-surface-variant">
              {team === "HR" ? "HR" : "Legal"} manager approval
            </p>
          </div>
          <StatusBadge status={isApproved ? "approved" : teamReview.status === "NEEDS_INFO" ? "needs-info" : "pending"} />
        </div>

        <Card className="flex flex-col gap-md">
          <h2 className="text-h3 font-h3 text-on-surface">Officer&apos;s Review Summary</h2>
          <div className="flex flex-col gap-sm">
            {definitions.map((def) => {
              const result = teamReview.itemResults.find((r) => r.checklistItemId === def.id);
              const itemDocs = docs
                .filter((d) => d.checklistItemId === def.id)
                .sort((a, b) => b.version - a.version);
              const latest = itemDocs[0];
              return (
                <div
                  key={def.id}
                  className={`p-sm rounded border-l-2 ${
                    result?.result === "FAIL"
                      ? "bg-error-container/10 border-error"
                      : "bg-surface-container-low border-outline-variant/50"
                  }`}
                >
                  <p className="text-label-md font-label-md text-on-surface mb-1">
                    {def.title} — {result?.result ?? "PENDING"}
                  </p>
                  {result?.note && (
                    <p className="text-body-sm font-body-sm text-on-surface-variant">{result.note}</p>
                  )}
                  {latest && (
                    <div className="mt-sm">
                      <DocumentCard fileName={latest.fileName} fileSizeBytes={latest.fileSizeBytes} uploadedAt={latest.uploadedAt} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="flex flex-col gap-md">
          {isApproved ? (
            <>
              <h2 className="text-h3 font-h3 text-on-surface">Approved</h2>
              <p className="text-body-sm font-body-sm text-on-surface-variant">
                Approved by {approver?.name ?? "unknown"}
                {teamReview.approvalNote ? ` — "${teamReview.approvalNote}"` : ""}
              </p>
              <form action={reopenAction.bind(null, request.id)} className="flex gap-sm items-center">
                <input
                  type="text"
                  name="reason"
                  placeholder="Reason for reopening (optional)"
                  className="flex-1 border border-outline-variant rounded-md px-sm py-xs text-body-sm font-body-sm"
                />
                <Button type="submit" variant="danger">
                  Reopen Approval
                </Button>
              </form>
            </>
          ) : (
            <>
              <h2 className="text-h3 font-h3 text-on-surface">Final Decision</h2>
              <p className="text-body-sm font-body-sm text-on-surface-variant">
                Review the checklist above before providing final authorization.
              </p>
              <form action={approveAction.bind(null, request.id)} className="flex gap-sm items-center">
                <input
                  type="text"
                  name="note"
                  placeholder="Approval note (optional)"
                  className="flex-1 border border-outline-variant rounded-md px-sm py-xs text-body-sm font-body-sm"
                />
                <Button type="submit" variant="primary">
                  Approve
                </Button>
              </form>
              <form action={requestClarificationAction.bind(null, request.id)} className="flex gap-sm items-center">
                <input
                  type="text"
                  name="message"
                  required
                  placeholder="What needs clarification from the vendor?"
                  className="flex-1 border border-outline-variant rounded-md px-sm py-xs text-body-sm font-body-sm"
                />
                <Button type="submit" variant="secondary">
                  Request Clarification
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </main>
  );
}
