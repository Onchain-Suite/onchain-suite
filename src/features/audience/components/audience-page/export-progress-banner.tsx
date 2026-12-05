import { Download04Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { cn } from "@/lib/utils";

import type { AudienceExportJobStatus } from "@/audience/audience.service";
import { progressPercent } from "@/audience/utils/audience-page-totals";

const ArrowDownTrayIcon = hugeicon(Download04Icon, "ArrowDownTrayIcon");

interface ExportProgressBannerProps {
  status: AudienceExportJobStatus;
  downloading: boolean;
  onDownload: () => void;
  onDismiss: () => void;
}

function exportTone(done: boolean, failed: boolean): string {
  if (failed) return "border-destructive/30 bg-destructive/5";
  if (done) return "border-success/30 bg-success-bg";
  return "border-primary/30 bg-primary/5";
}

/** Live progress banner for an export that redirected here; offers the download once the file is ready. */
export const ExportProgressBanner = memo(function ExportProgressBanner({
  status,
  downloading,
  onDownload,
  onDismiss,
}: ExportProgressBannerProps) {
  const state = String(status.state ?? "queued");
  const done = state === "completed";
  const failed = state === "failed" || state === "cancelled";
  const pct = progressPercent(status.progress);

  return (
    <div className={cn("rounded-2xl border p-4", exportTone(done, failed))}>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">
            {done
              ? "Your export is ready"
              : failed
                ? "Export didn't finish"
                : "Preparing your export…"}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {done
              ? "Download the file below - the link expires after a while."
              : failed
                ? "Please try the export again."
                : "This runs in the background - you can keep working."}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {done ? (
            <Button size="sm" onClick={onDownload} disabled={downloading}>
              <ArrowDownTrayIcon className="mr-2 size-4" aria-hidden="true" />
              {downloading ? "Downloading…" : "Download"}
            </Button>
          ) : null}
          <button
            type="button"
            onClick={onDismiss}
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Dismiss
          </button>
        </div>
      </div>
      {!done && !failed ? (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      ) : null}
    </div>
  );
});
