import { Tick02Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { Icon } from "@/components/common";

import { cn } from "@/lib/utils";

import { TemplateOptionsMenu } from "./template-options-menu";
import type {
  TemplateRow,
  TemplateRowActions,
} from "@/campaigns/types/template-selector";

interface SavedTemplateRowProps extends TemplateRowActions {
  row: TemplateRow;
  selected: boolean;
  isSaved: boolean;
}

function SavedTemplateRowImpl({
  row,
  selected,
  isSaved,
  onSelect,
  onHover,
  ...menuActions
}: SavedTemplateRowProps) {
  return (
    <div
      onClick={() => onSelect(row)}
      onMouseEnter={() => {
        if (!row.preview) onHover(row);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(row);
        }
      }}
      role="button"
      tabIndex={0}
      className={cn(
        "group flex cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-1.5 transition-colors",
        selected
          ? "border-primary bg-primary/5 ring-1 ring-primary/20"
          : "border-border hover:border-muted-foreground/30 hover:bg-muted/40"
      )}
    >
      <span
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold uppercase",
          selected
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground"
        )}
      >
        {row.title.trim().charAt(0) || "T"}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
        {row.title}
      </span>
      <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">
        {row.date}
      </span>
      {selected ? (
        <Icon icon={Tick02Icon} className="h-4 w-4 shrink-0 text-primary" />
      ) : null}
      <TemplateOptionsMenu
        row={row}
        isSaved={isSaved}
        compact
        {...menuActions}
      />
    </div>
  );
}

export const SavedTemplateRow = memo(SavedTemplateRowImpl);
