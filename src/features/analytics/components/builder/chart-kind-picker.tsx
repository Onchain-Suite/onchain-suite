"use client";

import { Icon } from "@/components/common";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { CHART_ICON } from "@/analytics/constants/chart-icons";
import type { ChartKind } from "@/analytics/contracts";
import { CHART_LABEL } from "@/analytics/data/metric-catalog";

interface ChartKindPickerProps {
  value: ChartKind;
  kinds: readonly ChartKind[];
  onChange: (kind: ChartKind) => void;
  /** Why a kind cannot be picked right now (a full page of tables), or null. */
  blockedReason: (kind: ChartKind) => string | null;
}

/** The chart types that suit the data, as icons you can see at once. */
export function ChartKindPicker({
  value,
  kinds,
  onChange,
  blockedReason,
}: ChartKindPickerProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={value}
        // Radix lets a single group be cleared; a chart always has a type.
        onValueChange={(v) => v && onChange(v as ChartKind)}
        aria-label="Chart"
      >
        {kinds.map((kind) => {
          const blocked = kind !== value ? blockedReason(kind) : null;
          return (
            <ToggleGroupItem
              key={kind}
              value={kind}
              aria-label={CHART_LABEL[kind]}
              title={blocked ?? CHART_LABEL[kind]}
              disabled={blocked !== null}
            >
              <Icon icon={CHART_ICON[kind]} className="size-4" />
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
      <span className="text-sm text-muted-foreground capitalize">
        {CHART_LABEL[value]}
      </span>
    </div>
  );
}
