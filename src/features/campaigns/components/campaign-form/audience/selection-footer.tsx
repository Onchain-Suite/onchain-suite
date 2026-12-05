import { memo } from "react";

interface SelectionFooterProps {
  allSelected: boolean;
  tabSelected: number;
  tabTotal: number;
  isSyncing: boolean;
  selectedCount: number;
  onClear: () => void;
}

export const SelectionFooter = memo(function SelectionFooter({
  allSelected,
  tabSelected,
  tabTotal,
  isSyncing,
  selectedCount,
  onClear,
}: SelectionFooterProps) {
  return (
    <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
      <span>
        {allSelected
          ? "Everyone selected"
          : `${tabSelected} of ${tabTotal} selected`}
        {isSyncing ? " · updating estimate…" : ""}
      </span>
      {selectedCount > 0 ? (
        <button
          type="button"
          onClick={onClear}
          className="font-medium text-link hover:underline"
        >
          Clear
        </button>
      ) : null}
    </div>
  );
});
