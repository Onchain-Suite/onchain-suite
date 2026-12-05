import { memo } from "react";

import { ImportHistoryRow } from "@/audience/components/import-export/jobs/import-history-row";
import { HISTORY_VISIBLE } from "@/audience/constants/import-export";
import type { ImportHistoryItem } from "@/audience/types/import-export";

interface ImportHistoryListProps {
  history: ImportHistoryItem[];
  onClear: () => void;
  onViewReport: (jobId: string, fileName: string) => void;
}

/** The ten most recent imports, with a Clear control. */
export const ImportHistoryList = memo(function ImportHistoryList({
  history,
  onClear,
  onViewReport,
}: ImportHistoryListProps) {
  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">
          Import history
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
          No imports yet. Upload a CSV or JSON file to get started.
        </div>
      ) : (
        <div className="space-y-2">
          {history.slice(0, HISTORY_VISIBLE).map((item) => (
            <ImportHistoryRow
              key={item.jobId}
              item={item}
              onViewReport={onViewReport}
            />
          ))}
        </div>
      )}
    </div>
  );
});
