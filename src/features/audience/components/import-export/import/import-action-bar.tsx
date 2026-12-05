import { memo } from "react";

interface ImportActionBarProps {
  summary: string;
  buttonTitle: string | undefined;
  disabled: boolean;
  label: string;
  onCancel: () => void;
  onImport: () => void;
}

/** Footer of the mapping step: readiness summary, Cancel and Import Data. */
export const ImportActionBar = memo(function ImportActionBar({
  summary,
  buttonTitle,
  disabled,
  label,
  onCancel,
  onImport,
}: ImportActionBarProps) {
  return (
    <div className="mt-8 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">{summary}</p>
      <div className="flex gap-3">
        <button
          onClick={onCancel}
          className="rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-card"
        >
          Cancel
        </button>
        <button
          onClick={onImport}
          title={buttonTitle}
          disabled={disabled}
          className="rounded-xl bg-primary px-6 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {label}
        </button>
      </div>
    </div>
  );
});
