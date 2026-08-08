import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { getChecklistDefinitions, getCurrentDocVersion } from "@/lib/domain/review";
import { getOnboardingRequest, getVendor, getRfp, listDocumentsForRequest } from "@/lib/store/index";
import { submitHrReviewAction } from "@/lib/actions/hr.actions";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DocumentCard } from "@/components/ui/DocumentCard";

export default async function HrReviewPage(props: PageProps<"/hr/review/[requestId]">) {
  const officer = requireRole(await getCurrentUser(), ["HR_OFFICER"]);
  const { requestId } = await props.params;
  const searchParams = await props.searchParams;
  const staleIds = typeof searchParams.stale === "string" ? searchParams.stale.split(",") : [];

  const request = getOnboardingRequest(requestId);
  if (!request) notFound();
  if (request.hrTeam.currentOwnerId !== officer.id) {
    return (
      <main className="p-xl">
        <Card>
          <p className="text-body-sm font-body-sm text-on-error-container">
            This review isn&apos;t assigned to you.
          </p>
        </Card>
      </main>
    );
  }

  const vendor = getVendor(request.vendorId);
  const rfp = getRfp(request.rfpId);
  const definitions = getChecklistDefinitions("HR");
  const docs = listDocumentsForRequest(requestId, "HR");

  return (
    <main className="p-xl flex justify-center">
      <Card className="w-full max-w-[48rem] flex flex-col gap-lg">
        <div>
          <h1 className="text-h1 font-h1 text-on-surface">
            {vendor?.name} — {rfp?.code}
          </h1>
          <p className="text-body-sm font-body-sm text-on-surface-variant">HR document review</p>
        </div>

        {staleIds.length > 0 && (
          <p className="text-body-sm font-body-sm text-on-error-container bg-error-container rounded-md px-md py-sm">
            New documents arrived for {staleIds.length} item(s) while you were reviewing —
            re-check those before resubmitting. Your other marks were saved.
          </p>
        )}

        <form action={submitHrReviewAction.bind(null, requestId)} className="flex flex-col gap-lg">
          {definitions.map((def) => {
            const itemDocs = docs
              .filter((d) => d.checklistItemId === def.id)
              .sort((a, b) => b.version - a.version);
            const latest = itemDocs[0];
            const existingResult = request.hrTeam.itemResults.find(
              (r) => r.checklistItemId === def.id,
            );
            const currentVersion = getCurrentDocVersion(requestId, "HR", def.id);
            const isStale = staleIds.includes(def.id);

            return (
              <div
                key={def.id}
                className={`border rounded-lg p-md flex flex-col gap-sm ${
                  isStale ? "border-error" : "border-outline-variant"
                }`}
              >
                <div>
                  <p className="text-body-md font-body-md font-semibold text-on-surface">
                    {def.title}
                    {isStale && (
                      <span className="text-label-md font-label-md text-error uppercase ml-sm">
                        Stale — refresh
                      </span>
                    )}
                  </p>
                  <p className="text-body-sm font-body-sm text-on-surface-variant">{def.description}</p>
                </div>

                {latest ? (
                  <DocumentCard
                    fileName={latest.fileName}
                    fileSizeBytes={latest.fileSizeBytes}
                    uploadedAt={latest.uploadedAt}
                  />
                ) : (
                  <p className="text-body-sm font-body-sm text-outline">No document uploaded.</p>
                )}

                <input type="hidden" name={`version-${def.id}`} value={currentVersion} />
                <div className="flex items-center gap-md">
                  <label className="text-label-md font-label-md text-on-surface-variant">
                    Result
                  </label>
                  <select
                    name={`result-${def.id}`}
                    required
                    defaultValue={
                      existingResult?.result === "PASS" || existingResult?.result === "FAIL"
                        ? existingResult.result
                        : ""
                    }
                    className="border border-outline-variant rounded-md px-sm py-xs text-body-sm font-body-sm"
                  >
                    <option value="" disabled>
                      — Select —
                    </option>
                    <option value="PASS">Pass</option>
                    <option value="FAIL">Fail</option>
                  </select>
                </div>
                <input
                  type="text"
                  name={`note-${def.id}`}
                  placeholder="Note (required for the compliance check; optional otherwise)"
                  defaultValue={existingResult?.note}
                  className="border border-outline-variant rounded-md px-sm py-xs text-body-sm font-body-sm"
                />
              </div>
            );
          })}

          <div className="flex justify-end">
            <Button type="submit" variant="primary">
              Submit Review
            </Button>
          </div>
        </form>
      </Card>
    </main>
  );
}
