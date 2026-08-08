type Status = "approved" | "pending" | "needs-info" | "rejected";

const LABELS: Record<Status, string> = {
  approved: "Approved",
  pending: "Pending",
  "needs-info": "Needs Info",
  rejected: "Rejected",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider status-${status}`}
    >
      {LABELS[status]}
    </span>
  );
}
