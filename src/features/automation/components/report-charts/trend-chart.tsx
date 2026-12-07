import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { cn } from "@/lib/utils";

import { ChartCard } from "./chart-card";
import { ChartLegend } from "./chart-legend";
import type { AutomationTimeSeriesPoint } from "@/automation/automation-report.service";
import {
  CHART_HEIGHT,
  SERIES,
  TREND_CONFIG,
} from "@/automation/constants/report-charts";
import { useTrendChartData } from "@/automation/hooks/use-report-chart-data";
import { formatCount } from "@/automation/utils/report-charts";

interface AutomationTrendChartProps {
  series: AutomationTimeSeriesPoint[];
}

const formatTick = (value: number) => formatCount(value);
const TREND_MARGIN = { left: 0, right: 8, top: 4 };

export function AutomationTrendChart({ series }: AutomationTrendChartProps) {
  const { data, totalEntries, totalDelivered } = useTrendChartData(series);

  return (
    <ChartCard
      title="Enrolments & deliveries over time"
      description="Contacts enrolled and messages delivered across your automations, by day."
      isEmpty={totalEntries === 0 && totalDelivered === 0}
      emptyLabel="No automation activity in this window yet"
      className="lg:col-span-2"
    >
      <ChartContainer
        config={TREND_CONFIG}
        className={cn("aspect-auto w-full", CHART_HEIGHT)}
      >
        <AreaChart data={data} margin={TREND_MARGIN}>
          <defs>
            <linearGradient id="fillEntries" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--color-entries)"
                stopOpacity={0.35}
              />
              <stop
                offset="100%"
                stopColor="var(--color-entries)"
                stopOpacity={0.02}
              />
            </linearGradient>
            <linearGradient id="fillDelivered" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--color-delivered)"
                stopOpacity={0.3}
              />
              <stop
                offset="100%"
                stopColor="var(--color-delivered)"
                stopOpacity={0.02}
              />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            minTickGap={28}
            interval="preserveStartEnd"
          />
          <YAxis
            tickFormatter={formatTick}
            tickLine={false}
            axisLine={false}
            width={40}
            allowDecimals={false}
          />
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent indicator="dot" />}
          />
          <Area
            type="monotone"
            dataKey="entries"
            stroke="var(--color-entries)"
            fill="url(#fillEntries)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="delivered"
            stroke="var(--color-delivered)"
            fill="url(#fillDelivered)"
            strokeWidth={2}
          />
        </AreaChart>
      </ChartContainer>
      <ChartLegend
        className="mt-4"
        items={[
          {
            label: TREND_CONFIG.entries.label,
            color: SERIES.captured.color,
            value: formatCount(totalEntries),
          },
          {
            label: TREND_CONFIG.delivered.label,
            color: SERIES.ctr.color,
            value: formatCount(totalDelivered),
          },
        ]}
      />
    </ChartCard>
  );
}
