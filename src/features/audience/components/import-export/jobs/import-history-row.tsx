import { memo } from "react";

import { cn } from "@/lib/utils";

import {
  CheckCircleIcon,
  CodeBracketIcon,
  DocumentTextIcon,
  ExclamationCircleIcon,
  MinusCircleIcon,
} from "@/audience/components/import-export/icons";
import type { ImportHistoryItem } from "@/audience/types/import-export";
import { formatShortDate } from "@/audience/utils/import-export/format";
import { describeImportHistoryItem } from "@/audience/utils/import-export/history";

interface ImportHistoryRowProps {
  item: ImportHistoryItem;
  onViewReport: (jobId: string, fileName: string) => void;
}

/** One past import with its status badge and (when done) a report link. */
export const ImportHistoryRow = memo(function ImportHistoryRow({
  item,
  onViewReport,
}: ImportHistoryRowProps) {
  const { badge, notes, isDone, isFailed, isPending, isExpired, hasNotes } =
    describeImportHistoryItem(item);
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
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
          <p className="truncate text-sm font-medium">{item.fileName}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatShortDate(item.createdAt)}
            {notes.length > 0 ? ` · ${notes.join(" · ")}` : ""}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {isDone ? (
          <button
            type="button"
            onClick={() => onViewReport(item.jobId, item.fileName)}
            className="text-xs font-medium text-link hover:underline"
          >
            View report
          </button>
        ) : null}
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
        >
          {badge.label}
        </span>
        {isFailed ? (
          <ExclamationCircleIcon
            className="h-5 w-5 text-destructive"
            aria-hidden="true"
          />
        ) : isExpired ? (
          <MinusCircleIcon
            className="h-5 w-5 text-muted-foreground"
            aria-hidden="true"
          />
        ) : hasNotes ? (
          <ExclamationCircleIcon
            className="h-5 w-5 text-warning"
            aria-hidden="true"
          />
        ) : isDone ? (
          <CheckCircleIcon
            className="h-5 w-5 text-success"
            aria-hidden="true"
          />
        ) : (
          <div
            className={cn(
              "h-4 w-4 rounded-full border-2 border-primary/30 border-t-primary",
              isPending && "animate-spin"
            )}
          />
        )}
      </div>
    </div>
  );
});
