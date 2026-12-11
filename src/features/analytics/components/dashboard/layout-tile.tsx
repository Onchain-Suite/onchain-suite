"use client";

import { Delete02Icon, Drag01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { SortableItemHandle } from "@/components/reui/sortable";

import { WIDTH_OPTIONS } from "@/analytics/constants/layout";
import type { ChartSpec } from "@/analytics/contracts";
import { useDashboardLayout } from "@/analytics/stores/dashboard-layout.store";
import { describeChart } from "@/analytics/utils/chart-spec";

interface LayoutTileProps {
  chart: ChartSpec;
}

/**
 * A chart while the page is being rearranged: a light tile, not the live chart,
 * so dragging stays smooth. A handle to drag, the width, and remove.
 */
export function LayoutTile({ chart }: LayoutTileProps) {
  const setSpan = useDashboardLayout((s) => s.setSpan);
  const remove = useDashboardLayout((s) => s.remove);
  return (
    <div className="flex h-full min-h-[120px] flex-col gap-3 rounded-xl border border-dashed border-primary/50 bg-card p-3">
      <div className="flex items-start gap-2">
        <SortableItemHandle asChild>
          <button
            type="button"
            aria-label={`Drag ${chart.title} to reorder`}
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            <Icon icon={Drag01Icon} className="size-4" />
          </button>
        </SortableItemHandle>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">
            {chart.title}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {describeChart(chart)}
          </p>
        </div>
        <button
          type="button"
          aria-label={`Remove ${chart.title}`}
          onClick={() => remove(chart.id)}
          className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-error focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          <Icon icon={Delete02Icon} className="size-4" />
        </button>
      </div>
      <div
        role="group"
        aria-label={`Width of ${chart.title}`}
        className="mt-auto flex items-center gap-1"
      >
        <span className="mr-1 text-xs text-muted-foreground">Width</span>
        {WIDTH_OPTIONS.map((w) => (
          <button
            key={w.span}
            type="button"
            aria-label={w.name}
            aria-pressed={chart.span === w.span}
            onClick={() => setSpan(chart.id, w.span)}
            className="h-6 rounded-md border border-border px-2 text-xs font-medium text-muted-foreground hover:text-foreground aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            {w.label}
          </button>
        ))}
      </div>
    </div>
  );
}
