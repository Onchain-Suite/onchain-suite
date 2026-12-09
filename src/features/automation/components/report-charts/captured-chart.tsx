import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { cn } from "@/lib/utils";

import { ChartCard } from "./chart-card";
import type { AutomationReportRow } from "@/automation/automation-report.service";
import {
  CAPTURED_CONFIG,
  CHART_HEIGHT,
} from "@/automation/constants/report-charts";
import { useCapturedChartData } from "@/automation/hooks/use-report-chart-data";
import { formatCount } from "@/automation/utils/report-chart-format";

export interface CapturedByAutomationChartProps {
  rows: AutomationReportRow[];
  limit?: number;
}

const formatTick = (value: number) => formatCount(value);
const CAPTURED_MARGIN = { left: 4, right: 16, top: 4, bottom: 4 };
const BAR_RADIUS: [number, number, number, number] = [0, 4, 4, 0];

export function CapturedByAutomationChart({
  rows,
  limit,
}: CapturedByAutomationChartProps) {
  const { data, shownCount, restCount } = useCapturedChartData(rows, limit);

  return (
    <ChartCard
      title="Enrolments by automation"
      description={`Entries into each automation${
        restCount > 0 ? `, top ${formatCount(shownCount)}` : ""
      }.`}
      isEmpty={data.length === 0}
      emptyLabel="No automation has enrolled a contact yet"
    >
      <ChartContainer
        config={CAPTURED_CONFIG}
        className={cn("aspect-auto w-full", CHART_HEIGHT)}
      >
        <BarChart data={data} layout="vertical" margin={CAPTURED_MARGIN}>
          <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
          <XAxis
            type="number"
            tickFormatter={formatTick}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={148}
            tickLine={false}
            axisLine={false}
          />
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel />}
          />
          <Bar
            dataKey="captured"
            fill="var(--color-captured)"
            radius={BAR_RADIUS}
            barSize={16}
          />
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
