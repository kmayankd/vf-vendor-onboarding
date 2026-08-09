import { getUser, getVendor, getRfp, listDocumentsForRequest } from "@/lib/store/index";
import { computeOverallStatus } from "@/lib/domain/onboarding";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DocumentCard } from "@/components/ui/DocumentCard";
import type { OnboardingRequest, TeamStatus } from "@/lib/types";

interface RfpDetailViewProps {
  request: OnboardingRequest;
  readOnly?: boolean;
  error?: string;
  issuePoAction?: (requestId: string) => Promise<void>;
  raiseQueryAction?: (requestId: string, formData: FormData) => Promise<void>;
}

function approvalRowStatus(status: TeamStatus): "approved" | "pending" | "needs-info" {
  if (status === "APPROVED") return "approved";
  if (status === "NEEDS_INFO") return "needs-info";
  return "pending";
}

function ApprovalRow({ label, status, note }: { label: string; status: "approved" | "pending" | "needs-info"; note: string }) {
  return (
    <div className="flex-1 bg-surface p-sm rounded-lg border border-outline-variant flex flex-col gap-xs">
      <div className="flex justify-between items-start">
        <p className="text-body-sm font-body-sm font-semibold text-on-surface">{label}</p>
        <StatusBadge status={status} />
      </div>
      <p className="text-label-md font-label-md text-on-surface-variant">{note}</p>
    </div>
  );
}

export function RfpDetailView({ request, readOnly, error, issuePoAction, raiseQueryAction }: RfpDetailViewProps) {
  const vendor = getVendor(request.vendorId);
  const rfp = getRfp(request.rfpId);
  const lead = request.procurementDecidedByUserId ? getUser(request.procurementDecidedByUserId) : undefined;
  const overallStatus = computeOverallStatus(request);
  const docs = [...listDocumentsForRequest(request.id, "HR"), ...listDocumentsForRequest(request.id, "LEGAL")];
  const gateOpen = request.hrTeam.status === "APPROVED" && request.legalTeam.status === "APPROVED";
  const approvalsRemaining = [request.hrTeam.status, request.legalTeam.status].filter((s) => s !== "APPROVED").length;

  return (
    <main className="p-xl flex justify-center">
      <div className="w-full max-w-[64rem] flex flex-col gap-lg">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-md">
          <div>
            <h1 className="text-h1 font-h1 text-on-surface">
              {vendor?.name} — {rfp?.code}
            </h1>
            <p className="text-body-sm font-body-sm text-on-surface-variant">
              Created {new Date(request.createdAt).toLocaleDateString()} — {overallStatus.replaceAll("_", " ")}
            </p>
          </div>
          {!readOnly && !request.poIssuedAt && (
            <form action={raiseQueryAction?.bind(null, request.id)} className="flex gap-sm items-center">
              <input
                type="text"
                name="message"
                required
                placeholder="What needs clarification from the vendor?"
                className="border border-outline-variant rounded-md px-sm py-xs text-body-sm font-body-sm"
              />
              <Button type="submit" variant="danger">
                Needs More Info
              </Button>
            </form>
          )}
        </div>

        {error && (
          <p className="text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
          <div className="lg:col-span-2 flex flex-col gap-lg">
            <Card>
              <h3 className="text-h3 font-h3 text-on-surface mb-md border-b border-outline-variant pb-sm">
                Executive Summary
              </h3>
              <div className="grid grid-cols-2 gap-md">
                <div>
                  <p className="text-label-md font-label-md text-on-surface-variant mb-xs">Vendor</p>
                  <p className="text-body-md font-body-md font-semibold text-on-surface">{vendor?.name}</p>
                </div>
                <div>
                  <p className="text-label-md font-label-md text-on-surface-variant mb-xs">Proposed Budget</p>
                  <p className="text-body-md font-body-md font-semibold text-on-surface">{request.budget ?? "—"}</p>
                </div>
                <div>
                  <p className="text-label-md font-label-md text-on-surface-variant mb-xs">Timeline</p>
                  <p className="text-body-md font-body-md font-semibold text-on-surface">{request.timeline ?? "—"}</p>
                </div>
                <div>
                  <p className="text-label-md font-label-md text-on-surface-variant mb-xs">Procurement Lead</p>
                  <p className="text-body-md font-body-md font-semibold text-on-surface">
                    {lead?.name ?? "Pending assignment"}
                  </p>
                </div>
                {request.scopeOverview && (
                  <div className="col-span-2">
                    <p className="text-label-md font-label-md text-on-surface-variant mb-xs">Scope Overview</p>
                    <p className="text-body-md font-body-md text-on-surface">{request.scopeOverview}</p>
                  </div>
                )}
              </div>
            </Card>

            <Card>
              <h3 className="text-h3 font-h3 text-on-surface mb-md border-b border-outline-variant pb-sm">
                Submitted Documents
              </h3>
              {docs.length === 0 ? (
                <p className="text-body-sm font-body-sm text-outline">No documents uploaded yet.</p>
              ) : (
                <div className="flex flex-col gap-sm">
                  {docs.map((doc) => (
                    <DocumentCard key={doc.id} fileName={doc.fileName} fileSizeBytes={doc.fileSizeBytes} uploadedAt={doc.uploadedAt} />
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="flex flex-col gap-lg">
            <Card>
              <h3 className="text-h3 font-h3 text-on-surface mb-md">Stakeholder Approvals</h3>
              <div className="flex flex-col gap-md">
                <ApprovalRow
                  label="HR"
                  status={approvalRowStatus(request.hrTeam.status)}
                  note={request.hrTeam.approvalNote ?? `Status: ${request.hrTeam.status.replaceAll("_", " ")}`}
                />
                <ApprovalRow
                  label="Legal"
                  status={approvalRowStatus(request.legalTeam.status)}
                  note={request.legalTeam.approvalNote ?? `Status: ${request.legalTeam.status.replaceAll("_", " ")}`}
                />
                <div className="flex-1 bg-surface-container-low p-sm rounded-lg border border-outline-variant opacity-80">
                  <div className="flex justify-between items-start">
                    <p className="text-body-sm font-body-sm font-semibold text-on-surface">Finance</p>
                    <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-surface-variant text-on-surface-variant">
                      Informational
                    </span>
                  </div>
                  <p className="text-label-md font-label-md text-on-surface-variant">
                    Not part of the closure gate (Decision #1).
                  </p>
                </div>
              </div>
            </Card>

            <Card className="flex flex-col items-center text-center">
              {request.poIssuedAt ? (
                <>
                  <span className="material-symbols-outlined text-primary text-4xl mb-sm">check_circle</span>
                  <h3 className="text-h3 font-h3 text-on-surface mb-xs">PO Issued</h3>
                  <p className="text-body-sm font-body-sm text-on-surface-variant">{request.poNumber}</p>
                </>
              ) : gateOpen ? (
                <>
                  <span className="material-symbols-outlined text-primary text-4xl mb-sm">lock_open</span>
                  <h3 className="text-h3 font-h3 text-on-surface mb-xs">Closure Gate Open</h3>
                  <p className="text-body-sm font-body-sm text-on-surface-variant mb-lg">
                    HR and Legal have both approved. Ready to issue the Purchase Order.
                  </p>
                  {!readOnly && issuePoAction && (
                    <form action={issuePoAction.bind(null, request.id)} className="w-full">
                      <Button type="submit" variant="primary" className="w-full">
                        Issue Purchase Order
                      </Button>
                    </form>
                  )}
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-outline text-4xl mb-sm">lock</span>
                  <h3 className="text-h3 font-h3 text-on-surface mb-xs">Closure Gate Locked</h3>
                  <p className="text-body-sm font-body-sm text-on-surface-variant mb-lg">
                    The &apos;Issue Purchase Order&apos; action requires HR and Legal approval.
                  </p>
                  <Button type="button" variant="secondary" disabled className="w-full cursor-not-allowed">
                    Issue Purchase Order
                  </Button>
                  <p className="text-label-md font-label-md text-outline mt-sm">
                    {approvalsRemaining} of 2 Approvals Remaining
                  </p>
                </>
              )}
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
