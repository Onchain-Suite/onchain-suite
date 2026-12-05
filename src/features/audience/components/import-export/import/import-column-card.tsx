import { memo } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { CheckIcon } from "@/audience/components/import-export/icons";
import { FIELD_OPTIONS, SKIP_VALUE } from "@/audience/constants/import-export";
import type { CSVColumn } from "@/audience/types/import-export";

interface ImportColumnCardProps {
  column: CSVColumn;
  index: number;
  isPresetMapped: boolean;
  onMap: (index: number, value: string) => void;
}

/** One CSV column: its samples, mapped state and the target-field picker. */
export const ImportColumnCard = memo(function ImportColumnCard({
  column,
  index,
  isPresetMapped,
  onMap,
}: ImportColumnCardProps) {
  const isMapped = Boolean(column.mappedTo);
  return (
    <div
      className={`rounded-xl border bg-card p-3 transition-colors ${
        isMapped ? "border-primary/40" : "border-border"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-medium" title={column.header}>
          {column.header}
        </p>
        {isMapped ? (
          <CheckIcon
            className="h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
        ) : isPresetMapped ? (
          <span className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-link">
            Preset
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            Skipped
          </span>
        )}
      </div>
      <p
        className="mt-1 truncate font-mono text-[11px] text-muted-foreground"
        title={column.sample.join(", ")}
      >
        {column.sample.slice(0, 2).join(", ")}
        {column.sample.length > 2 && "…"}
      </p>
      <Select
        value={column.mappedTo === "" ? SKIP_VALUE : column.mappedTo}
        onValueChange={(v) => onMap(index, v === SKIP_VALUE ? "" : v)}
      >
        <SelectTrigger className="mt-2.5 h-9 w-full rounded-lg border-border bg-background text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="rounded-xl">
          {FIELD_OPTIONS.map((option) => (
            <SelectItem
              key={option.value || SKIP_VALUE}
              value={option.value || SKIP_VALUE}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
});
