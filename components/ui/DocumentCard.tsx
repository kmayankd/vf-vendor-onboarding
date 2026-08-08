interface DocumentCardProps {
  fileName: string;
  fileSizeBytes?: number;
  uploadedAt: number;
  onRemove?: () => void;
}

function formatSize(bytes?: number): string {
  if (!bytes) return "";
  const mb = bytes / (1024 * 1024);
  return mb >= 0.1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

export function DocumentCard({ fileName, fileSizeBytes, uploadedAt }: DocumentCardProps) {
  const sizeLabel = formatSize(fileSizeBytes);
  const dateLabel = new Date(uploadedAt).toLocaleDateString();

  return (
    <div className="flex items-center gap-md p-sm border border-outline-variant rounded-lg bg-surface">
      <span className="material-symbols-outlined text-on-surface-variant">description</span>
      <div className="flex-1 min-w-0">
        <p className="text-body-sm font-body-sm text-on-surface truncate">{fileName}</p>
        <p className="text-label-md font-label-md text-on-surface-variant">
          {[sizeLabel, `Uploaded ${dateLabel}`].filter(Boolean).join(" • ")}
        </p>
      </div>
      <button
        type="button"
        className="text-on-surface-variant hover:text-primary p-xs rounded-full hover:bg-surface-variant transition-colors"
        aria-label="Download"
      >
        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
          download
        </span>
      </button>
    </div>
  );
}
