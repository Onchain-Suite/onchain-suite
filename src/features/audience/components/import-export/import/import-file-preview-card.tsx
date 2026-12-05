import { memo } from "react";

import type { AudienceImportExportFormat } from "@/audience/audience.service";
import {
  CodeBracketIcon,
  DocumentTextIcon,
  TableCellsIcon,
} from "@/audience/components/import-export/icons";
import { FilePreviewTable } from "@/audience/components/import-export/import/file-preview-table";
import type { PreviewTable } from "@/audience/types/import-export";
import { toHumanBytes } from "@/audience/utils/import-export/format";

interface ImportFilePreviewCardProps {
  file: File;
  format: AudienceImportExportFormat | null;
  previewTable: PreviewTable | null;
  previewText: string;
  previewError: string;
}

/** Name, size and first rows (or text snippet) of the chosen file. */
export const ImportFilePreviewCard = memo(function ImportFilePreviewCard({
  file,
  format,
  previewTable,
  previewText,
  previewError,
}: ImportFilePreviewCardProps) {
  return (
    <div className="mb-6 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium">Preview</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {file.name} · {toHumanBytes(file.size)}
            {format ? ` · ${format.toUpperCase()}` : ""}
          </p>
        </div>
        <div className="shrink-0">
          {format === "json" ? (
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
        </div>
      </div>
      {previewError.length > 0 ? (
        <div className="mt-4 rounded-xl border border-border bg-muted p-4 text-sm text-destructive">
          {previewError}
        </div>
      ) : previewTable ? (
        <div className="mt-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <TableCellsIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Showing first {previewTable.rows.length} row
            {previewTable.rows.length === 1 ? "" : "s"}
          </p>
          <FilePreviewTable table={previewTable} />
        </div>
      ) : (
        <pre className="mt-4 max-h-64 overflow-auto rounded-xl border border-border bg-muted p-4 text-xs text-muted-foreground">
          {previewText.length > 0 ? previewText : "Preview unavailable."}
        </pre>
      )}
    </div>
  );
});
