"use client";

import { Delete02Icon, Drag01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { IconTile } from "@/components/reui/icon-tile";
import { SortableItemHandle } from "@/components/reui/sortable";

import { WidthGlyph } from "./width-glyph";
import { CHART_ICON } from "@/analytics/constants/chart-icons";
import { WIDTH_OPTIONS } from "@/analytics/constants/layout";
import type { ChartSpec } from "@/analytics/contracts";
import { CHART_LABEL } from "@/analytics/data/metric-catalog";
import { useDashboardLayout } from "@/analytics/stores/dashboard-layout.store";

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
        <IconTile variant="outline" size="xs">
          <Icon icon={CHART_ICON[chart.chart]} />
        </IconTile>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">
            {chart.title}
          </p>
          <p className="truncate text-xs text-muted-foreground capitalize">
            {CHART_LABEL[chart.chart]}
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
      <div className="mt-auto flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Width</span>
        <div
          role="group"
          aria-label={`Width of ${chart.title}`}
          className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5"
        >
          {WIDTH_OPTIONS.map((w) => (
            <button
              key={w.span}
              type="button"
              aria-label={w.name}
              title={w.name}
              aria-pressed={chart.span === w.span}
              onClick={() => setSpan(chart.id, w.span)}
              className="flex h-6 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-background aria-pressed:text-primary aria-pressed:shadow-xs focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
            >
              <WidthGlyph columns={w.span} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
