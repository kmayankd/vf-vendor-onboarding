import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/rbac";
import { getOnboardingRequest } from "@/lib/store/index";
import { RfpDetailView } from "@/components/domain/RfpDetailView";

export default async function FinanceRfpDetailPage(props: PageProps<"/finance/rfps/[requestId]">) {
  const manager = requireRole(await getCurrentUser(), ["FINANCE_MANAGER"]);
  const { requestId } = await props.params;

  const request = getOnboardingRequest(requestId);
  if (!request || request.createdByUserId !== manager.id) notFound();

  return <RfpDetailView request={request} readOnly />;
}
