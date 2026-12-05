import { memo } from "react";

import { formatCount } from "@/utils/number-format";

import type { AudienceImportIssue } from "@/audience/audience.service";
import { ExclamationCircleIcon } from "@/audience/components/import-export/icons";

interface ImportWarningsPanelProps {
  warnings: AudienceImportIssue[];
}

/** Rows that were saved without a usable wallet (first six listed). */
export const ImportWarningsPanel = memo(function ImportWarningsPanel({
  warnings,
}: ImportWarningsPanelProps) {
  const warningCount = warnings.length;
  return (
    <div className="mt-4 rounded-xl border border-warning/40 bg-warning-bg p-4">
      <div className="flex items-start gap-2">
        <ExclamationCircleIcon
          className="mt-0.5 h-4 w-4 shrink-0 text-warning"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">
            {formatCount(warningCount)} contact
            {warningCount === 1 ? "" : "s"} imported without a wallet
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            These rows were saved, but their wallet column could not be used:
          </p>
          <ul className="mt-2 space-y-1.5">
            {warnings.slice(0, 6).map((w, i) => (
              <li
                key={`${w.rowNumber ?? "row"}-${w.code ?? i}`}
                className="flex items-start gap-2 text-xs text-muted-foreground"
              >
                {typeof w.rowNumber === "number" ? (
                  <span className="shrink-0 tabular-nums text-muted-foreground/70">
                    Row {formatCount(w.rowNumber)}
                  </span>
                ) : null}
                <span className="min-w-0 text-foreground/80">
                  {w.message ?? w.code ?? "Wallet not recognised"}
                </span>
              </li>
            ))}
          </ul>
          {warningCount > 6 ? (
            <p className="mt-2 text-xs text-muted-foreground">
              + {formatCount(warningCount - 6)} more
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
});
