import { memo } from "react";

import type { AudienceImportExportFormat } from "@/audience/audience.service";
import {
  CodeBracketIcon,
  DocumentTextIcon,
} from "@/audience/components/import-export/icons";

interface ExportFormatButtonsProps {
  disabled: boolean;
  onExport: (format: AudienceImportExportFormat) => void;
}

/** Choose CSV or JSON to start an export. */
export const ExportFormatButtons = memo(function ExportFormatButtons({
  disabled,
  onExport,
}: ExportFormatButtonsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <button
        onClick={() => onExport("csv")}
        disabled={disabled}
        className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-6 text-left transition-colors hover:border-primary/50 hover:bg-primary/5 disabled:opacity-50"
      >
        <DocumentTextIcon
          className="h-6 w-6 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
          aria-hidden="true"
        />
        <div>
          <p className="font-medium">Export as CSV</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Spreadsheet compatible
          </p>
        </div>
      </button>
      <button
        onClick={() => onExport("json")}
        disabled={disabled}
        className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-6 text-left transition-colors hover:border-primary/50 hover:bg-primary/5 disabled:opacity-50"
      >
        <CodeBracketIcon
          className="h-6 w-6 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
          aria-hidden="true"
        />
        <div>
          <p className="font-medium">Export as JSON</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Developer friendly
          </p>
        </div>
      </button>
    </div>
  );
});
