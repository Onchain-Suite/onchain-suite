import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { cn } from "@/lib/utils";

import type { CapturedByAutomationChartProps } from "./captured-chart";
import { ChartCard } from "./chart-card";
import { ChartLegend } from "./chart-legend";
import { NoValue } from "@/automation/components/no-value";
import {
  CHART_HEIGHT,
  RATE_CONFIG,
  SERIES,
} from "@/automation/constants/report-charts";
import { useEngagementChartData } from "@/automation/hooks/use-report-chart-data";

const ENGAGEMENT_MARGIN = { left: 0, right: 8 };
const BAR_RADIUS: [number, number, number, number] = [4, 4, 0, 0];

const formatPercentTick = (value: number) => `${value}%`;
const formatRate = (value: unknown) => (
  <span className="font-medium tabular-nums">
    {typeof value === "number" ? `${value.toFixed(1)}%` : <NoValue />}
  </span>
);

export function EngagementByAutomationChart({
  rows,
  limit,
}: CapturedByAutomationChartProps) {
  const data = useEngagementChartData(rows, limit);

  return (
    <ChartCard
      title="Open rate vs CTR by automation"
      description="Per-automation engagement; the tiles above show the org-wide rate."
      isEmpty={data.length === 0}
      emptyLabel="No automation has delivered an email yet"
    >
      <ChartContainer
        config={RATE_CONFIG}
        className={cn("aspect-auto w-full", CHART_HEIGHT)}
      >
        <BarChart data={data} margin={ENGAGEMENT_MARGIN}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            interval={0}
            height={48}
            angle={-30}
            textAnchor="end"
          />
          <YAxis
            tickFormatter={formatPercentTick}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent indicator="dot" formatter={formatRate} />
            }
          />
          <Bar
            dataKey="openRate"
            fill="var(--color-openRate)"
            radius={BAR_RADIUS}
            barSize={14}
          />
          <Bar
            dataKey="clickRate"
            fill="var(--color-clickRate)"
            radius={BAR_RADIUS}
            barSize={14}
          />
        </BarChart>
      </ChartContainer>
      <ChartLegend
        className="mt-4"
        items={[
          { label: SERIES.open.label, color: SERIES.open.color },
          { label: SERIES.ctr.label, color: SERIES.ctr.color },
        ]}
      />
    </ChartCard>
  );
}
