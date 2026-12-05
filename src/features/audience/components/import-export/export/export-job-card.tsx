import { memo } from "react";

import { formatCount } from "@/utils/number-format";

import type { AudienceExportJobStatus } from "@/audience/audience.service";
import { EXPORT_TERMINAL_STATES } from "@/audience/constants/import-export";

interface ExportJobCardProps {
  exportJobId: string;
  exportStatus: AudienceExportJobStatus | null;
  cancelPending: boolean;
  downloadPending: boolean;
  onCancel: () => void;
  onDownload: () => void;
}

/** The running export: id, Cancel/Download, progress bar and status line. */
export const ExportJobCard = memo(function ExportJobCard({
  exportJobId,
  exportStatus,
  cancelPending,
  downloadPending,
  onCancel,
  onDownload,
}: ExportJobCardProps) {
  const state = String(exportStatus?.state ?? "");
  const progress = Math.max(
    0,
    Math.min(
      100,
      Number(exportStatus?.progress ?? (state === "completed" ? 100 : 0))
    )
  );
  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">Export job</p>
          <p className="mt-1 text-xs text-muted-foreground break-all">
            {exportJobId}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onCancel}
            disabled={cancelPending || EXPORT_TERMINAL_STATES.includes(state)}
            className="rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-muted disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onDownload}
            disabled={downloadPending || state !== "completed"}
            className="rounded-xl bg-primary px-3 py-2 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            Download
          </button>
        </div>
      </div>
      <div className="mt-4">
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Status: {String(exportStatus?.state ?? "queued")}
          {typeof exportStatus?.processedRows === "number"
            ? ` · ${formatCount(exportStatus.processedRows)} processed`
            : ""}
        </p>
      </div>
    </div>
  );
});
