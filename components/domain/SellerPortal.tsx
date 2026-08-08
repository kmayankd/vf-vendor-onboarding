import { getChecklistDefinitions } from "@/lib/domain/review";
import { listDocumentsForRequest, getRfp } from "@/lib/store/index";
import { uploadDocumentAction } from "@/lib/actions/seller.actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DocumentCard } from "@/components/ui/DocumentCard";
import type { OnboardingRequest, Team } from "@/lib/types";

const STATUS_MAP: Record<
  OnboardingRequest["hrTeam"]["status"],
  "approved" | "pending" | "needs-info" | "rejected" | null
> = {
  NOT_STARTED: null,
  PENDING: "pending",
  NEEDS_INFO: "needs-info",
  APPROVED: "approved",
};

function TeamSection({ request, team }: { request: OnboardingRequest; team: Team }) {
  const teamReview = team === "HR" ? request.hrTeam : request.legalTeam;
  const badgeStatus = STATUS_MAP[teamReview.status];
  const items = getChecklistDefinitions(team);
  const docs = listDocumentsForRequest(request.id, team);

  return (
    <Card className="flex flex-col gap-md">
      <div className="flex items-center justify-between">
        <h2 className="text-h2 font-h2 text-on-surface">{team === "HR" ? "HR Documents" : "Legal Documents"}</h2>
        {badgeStatus && <StatusBadge status={badgeStatus} />}
      </div>
      <div className="flex flex-col gap-sm">
        {items.map((item) => {
          const itemDocs = docs
            .filter((d) => d.checklistItemId === item.id)
            .sort((a, b) => b.version - a.version);
          const latest = itemDocs[0];
          return (
            <div key={item.id} className="border border-outline-variant rounded-lg p-sm flex flex-col gap-sm">
              <div>
                <p className="text-body-md font-body-md font-semibold text-on-surface">{item.title}</p>
                <p className="text-body-sm font-body-sm text-on-surface-variant">{item.description}</p>
              </div>
              {latest && (
                <DocumentCard
                  fileName={latest.fileName}
                  fileSizeBytes={latest.fileSizeBytes}
                  uploadedAt={latest.uploadedAt}
                />
              )}
              <form
                action={uploadDocumentAction.bind(null, request.id, team, item.id)}
                className="flex items-center gap-sm"
              >
                <input
                  type="file"
                  name="file"
                  required
                  className="text-body-sm font-body-sm text-on-surface-variant flex-1"
                />
                <Button type="submit" variant="secondary">
                  {latest ? "Re-upload" : "Upload"}
                </Button>
              </form>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function SellerPortal({ request }: { request: OnboardingRequest }) {
  const rfp = getRfp(request.rfpId);

  return (
    <div className="flex flex-col gap-lg">
      <div>
        <h1 className="text-h1 font-h1 text-on-surface">{rfp?.code}</h1>
        {rfp?.title && (
          <p className="text-body-sm font-body-sm text-on-surface-variant">{rfp.title}</p>
        )}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-lg">
        <TeamSection request={request} team="HR" />
        <TeamSection request={request} team="LEGAL" />
      </div>
    </div>
  );
}
