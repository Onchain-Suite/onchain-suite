import { memo } from "react";

import { cn } from "@/lib/utils";
import { formatCount } from "@/utils/number-format";

import type { AudienceImportJobStatus } from "@/audience/audience.service";
import {
  type ImportBannerTone,
  summarizeImport,
} from "@/audience/utils/audience-page-import-summary";

const TONE_CLASS: Record<ImportBannerTone, string> = {
  failed: "border-destructive/30 bg-destructive/5",
  warning: "border-warning/40 bg-warning-bg",
  success: "border-success/30 bg-success-bg",
  active: "border-primary/30 bg-primary/5",
};

interface ImportProgressBannerProps {
  status: AudienceImportJobStatus;
  onDismiss: () => void;
}

function importTitle(s: ReturnType<typeof summarizeImport>): string {
  if (s.done) {
    return s.doneWithNotes
      ? "Import complete, with items to review"
      : "Import complete";
  }
  if (s.failed) return "Import didn't finish";
  return s.queued ? "Import queued…" : "Importing your contacts…";
}

function importDetail(s: ReturnType<typeof summarizeImport>): string {
  if (s.done) return `${s.doneParts.join(" · ")}.`;
  if (s.failed) return s.failureMessage;
  if (s.queued) {
    return "Queued on the import worker - large files can take a few minutes. This keeps running if you leave.";
  }
  return s.totalRows !== null && s.totalRows > 0
    ? `${formatCount(s.processed)} of ${formatCount(s.totalRows)} rows`
    : "Starting up…";
}

/** Live progress banner for an import that redirected to the audience page. */
export const ImportProgressBanner = memo(function ImportProgressBanner({
  status,
  onDismiss,
}: ImportProgressBannerProps) {
  const summary = summarizeImport(status);

  return (
    <div className={cn("rounded-2xl border p-4", TONE_CLASS[summary.tone])}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">
            {importTitle(summary)}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {importDetail(summary)}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          Dismiss
        </button>
      </div>
      {!summary.done && !summary.failed ? (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${summary.pct}%` }}
          />
        </div>
      ) : null}
    </div>
  );
});
