"use client";

import { memo, useState } from "react";

import { ChartContainer } from "@/components/ui/chart";

import { renderReportChartBody } from "./report-chart-body";
import { ArrowPathIcon, PhotoIcon } from "./report-icons";
import {
  CHART_DISPLAY_TYPES,
  CHART_TYPE_CAPTIONS,
  type ChartDisplayType,
} from "@/intelligence/constants/report";
import type { IntelligenceQueryReportChart } from "@/intelligence/contracts";
import { useReportChartExport } from "@/intelligence/hooks/use-report-chart-export";
import {
  buildChartConfig,
  initialDisplayType,
  resolveChartKeys,
} from "@/intelligence/utils/report-chart";
import { prettifyLabel } from "@/intelligence/utils/report-format";

interface ReportChartCardProps {
  chart: IntelligenceQueryReportChart;
  compact?: boolean;
}

/**
 * Renders one backend-suggested chart (line/bar/pie) in a card with an
 * OnchainSuite branding footer and a PNG export action. The whole card -
 * title, chart, footer - is what gets rasterized, so the exported image is
 * share-ready for social/investor updates.
 */
export const ReportChartCard = memo(function ReportChartCard({
  chart,
  compact = false,
}: ReportChartCardProps) {
  // Users can re-render the suggested chart as any type - keys are mapped
  // across shapes (x/y <-> label/value) in resolveChartKeys.
  const [displayType, setDisplayType] = useState<ChartDisplayType>(() =>
    initialDisplayType(chart)
  );
  const { cardRef, exporting, exportImage } = useReportChartExport(
    chart.title,
    displayType
  );

  const keys = resolveChartKeys(chart);
  const chartConfig = buildChartConfig(displayType, keys);
  const body = renderReportChartBody(chart, displayType, keys);

  if (!body) return null;

  return (
    <div
      ref={cardRef}
      className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-foreground">
            {prettifyLabel(chart.title)}
          </div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            {CHART_TYPE_CAPTIONS[displayType]}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div
            className="inline-flex overflow-hidden rounded-lg border border-border"
            role="group"
            aria-label="Chart type"
          >
            {CHART_DISPLAY_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setDisplayType(type)}
                aria-pressed={displayType === type}
                className={`px-2 py-1.5 text-[11px] font-medium capitalize transition-colors ${
                  displayType === type
                    ? "bg-primary/10 text-link"
                    : "bg-background text-muted-foreground hover:bg-muted/40"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={exportImage}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/40 disabled:opacity-50"
            aria-label={`Export ${chart.title} as image`}
          >
            {exporting ? (
              <ArrowPathIcon
                className="h-3.5 w-3.5 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <PhotoIcon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Export image
          </button>
        </div>
      </div>
      <div className="px-2 py-3">
        <ChartContainer
          config={chartConfig}
          className={compact ? "aspect-[2/1] w-full" : "aspect-[16/9] w-full"}
        >
          {body}
        </ChartContainer>
      </div>
      {/* Branding footer - part of the card so it lands in the exported PNG. */}
      <div className="flex items-center justify-between border-t border-border/60 bg-muted/20 px-4 py-2.5">
        <span className="text-xs font-semibold tracking-tight text-foreground">
          OnchainSuite
        </span>
        <span className="text-[11px] text-muted-foreground">
          Onchain intelligence · onchainsuite.com
        </span>
      </div>
    </div>
  );
});
