import {
  getNeedsInfoQuery,
  getOnboardingRequest,
  listNeedsInfoQueriesForRequest,
  nextId,
  saveNeedsInfoQuery,
} from "@/lib/store/index";
import { now } from "@/lib/clock";
import { notifyAllStakeholders } from "@/lib/domain/notifications";
import type { QueryResponse } from "@/lib/types";

export function listOpenQueriesForRequest(requestId: string) {
  return listNeedsInfoQueriesForRequest(requestId).filter((q) => q.status !== "RESOLVED");
}

// Edge case #16/#30 — a response always lands with whoever currently owns the
// query (raiser by default), never auto-resolves it (edge case #25 — only the
// reviewer taking action, e.g. a clean re-review or approval, resolves it).
export function respondToQuery(
  queryId: string,
  message: string,
): { success: boolean; error?: string } {
  const query = getNeedsInfoQuery(queryId);
  if (!query) return { success: false, error: "Query not found." };
  if (query.status === "RESOLVED") return { success: false, error: "This query is already resolved." };

  const response: QueryResponse = {
    id: nextId("qresp"),
    respondedAt: now(),
    message,
    documentIds: [],
  };
  query.responses.push(response);
  query.status = "PARTIALLY_RESPONDED";
  saveNeedsInfoQuery(query);

  const request = getOnboardingRequest(query.onboardingRequestId);
  if (request) {
    notifyAllStakeholders(request, `Vendor responded to a ${query.team} query.`);
  }

  return { success: true };
}
