import { memo } from "react";

import {
  CheckCircleIcon,
  CodeBracketIcon,
  DocumentTextIcon,
  ExclamationCircleIcon,
} from "@/audience/components/import-export/icons";
import { HISTORY_VISIBLE } from "@/audience/constants/import-export";
import type { ExportHistoryItem } from "@/audience/types/import-export";
import {
  formatShortDate,
  toHumanBytes,
} from "@/audience/utils/import-export/format";

interface ExportHistoryListProps {
  history: ExportHistoryItem[];
  onClear: () => void;
}

/** The ten most recent exports, with a Clear control. */
export const ExportHistoryList = memo(function ExportHistoryList({
  history,
  onClear,
}: ExportHistoryListProps) {
  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">
          Export history
        </h3>
        {history.length > 0 && (
          <button
            onClick={onClear}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        )}
      </div>
      {history.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No exports yet. Choose CSV or JSON to generate your first export.
        </div>
      ) : (
        <div className="space-y-2">
          {history.slice(0, HISTORY_VISIBLE).map((item) => (
            <div
              key={item.jobId}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                {item.format === "json" ? (
                  <CodeBracketIcon
                    className="h-5 w-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                ) : (
                  <DocumentTextIcon
                    className="h-5 w-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    audience-export-{item.jobId}.{item.format}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatShortDate(item.createdAt)} · {String(item.status)}
                    {typeof item.fileSizeBytes === "number"
                      ? ` · ${toHumanBytes(item.fileSizeBytes)}`
                      : ""}
                  </p>
                </div>
              </div>
              {item.status === "completed" ? (
                <CheckCircleIcon
                  className="h-5 w-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
              ) : item.status === "failed" ? (
                <ExclamationCircleIcon
                  className="h-5 w-5 shrink-0 text-destructive"
                  aria-hidden="true"
                />
              ) : (
                <div className="h-5 w-5 shrink-0 rounded-full bg-primary/10" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
});
