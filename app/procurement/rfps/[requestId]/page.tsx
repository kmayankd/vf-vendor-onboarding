import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { getOnboardingRequest } from "@/lib/store/index";
import { issuePurchaseOrderAction, raiseProcurementQueryAction } from "@/lib/actions/procurement.actions";
import { RfpDetailView } from "@/components/domain/RfpDetailView";

export default async function ProcurementRfpDetailPage(
  props: PageProps<"/procurement/rfps/[requestId]">,
) {
  requireRole(await getCurrentUser(), ["PROCUREMENT_MANAGER"]);
  const { requestId } = await props.params;
  const searchParams = await props.searchParams;
  const error = typeof searchParams.error === "string" ? searchParams.error : undefined;

  const request = getOnboardingRequest(requestId);
  if (!request) notFound();

  return (
    <RfpDetailView
      request={request}
      error={error}
      issuePoAction={issuePurchaseOrderAction}
      raiseQueryAction={raiseProcurementQueryAction}
    />
  );
}
