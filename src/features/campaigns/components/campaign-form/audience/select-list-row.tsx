import { memo } from "react";

import { cn } from "@/lib/utils";

import { SelectionCheck } from "@/campaigns/components/campaign-form/audience/selection-check";
import type { SelectListRow as SelectListRowData } from "@/campaigns/utils/audience-step-rows";

interface SelectListRowProps {
  row: SelectListRowData;
  selected: boolean;
  onToggle: (id: string) => void;
}

export const SelectListRow = memo(function SelectListRow({
  row,
  selected,
  onToggle,
}: SelectListRowProps) {
  // Lock only UNSELECTED unreachable rows - an already-selected row stays
  // clickable so a channel switch can't trap a selection.
  const locked = Boolean(row.disabled) && !selected;
  return (
    <li>
      <button
        type="button"
        disabled={locked}
        onClick={() => onToggle(row.id)}
        className={cn(
          "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40",
          selected && "bg-primary/[0.04]",
          locked && "cursor-not-allowed opacity-45 hover:bg-transparent"
        )}
      >
        <SelectionCheck selected={selected} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-foreground">
            {row.title}
          </span>
          {row.sub ? (
            <span className="block truncate text-xs text-muted-foreground">
              {row.sub}
            </span>
          ) : null}
        </span>
        {row.disabled && row.disabledHint ? (
          <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            {row.disabledHint}
          </span>
        ) : row.trailing ? (
          <span className="shrink-0 font-mono text-xs text-muted-foreground">
            {row.trailing}
          </span>
        ) : typeof row.count === "number" ? (
          <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
            {row.count.toLocaleString()}
          </span>
        ) : null}
      </button>
    </li>
  );
});
