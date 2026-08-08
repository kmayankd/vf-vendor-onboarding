interface ChecklistItemRowProps {
  title: string;
  description: string;
  result: "PENDING" | "PASS" | "FAIL";
  note?: string;
}

export function ChecklistItemRow({ title, description, result, note }: ChecklistItemRowProps) {
  return (
    <div className="flex items-start justify-between gap-md p-sm border border-outline-variant rounded-lg">
      <div className="flex-1">
        <p className="text-body-md font-body-md font-semibold text-on-surface">{title}</p>
        <p className="text-body-sm font-body-sm text-on-surface-variant">{description}</p>
        {note && (
          <p className="text-body-sm font-body-sm text-on-surface-variant italic mt-xs">
            &ldquo;{note}&rdquo;
          </p>
        )}
      </div>
      <span
        className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
          result === "PASS"
            ? "status-approved"
            : result === "FAIL"
              ? "status-rejected"
              : "status-pending"
        }`}
      >
        {result}
      </span>
    </div>
  );
}
