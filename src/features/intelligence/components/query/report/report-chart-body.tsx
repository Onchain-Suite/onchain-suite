import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";

import { ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

import {
  CHART_COLORS,
  type ChartDisplayType,
} from "@/intelligence/constants/report";
import type { IntelligenceQueryReportChart } from "@/intelligence/contracts";
import {
  canRenderChart,
  type ResolvedChartKeys,
} from "@/intelligence/utils/report-chart";
import { formatAxisTick } from "@/intelligence/utils/report-format";

/**
 * Returns the recharts element for the display type (or null when the keys it
 * needs are missing). A plain function, not a component: ChartContainer's
 * responsive wrapper injects width/height into its direct child.
 */
export function renderReportChartBody(
  chart: IntelligenceQueryReportChart,
  displayType: ChartDisplayType,
  keys: ResolvedChartKeys
) {
  const { xKey, yKey, labelKey, valueKey } = keys;
  if (!canRenderChart(displayType, keys)) return null;

  if (displayType === "line") {
    return (
      <LineChart data={chart.data} margin={{ left: 4, right: 12, top: 8 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey={xKey}
          tickLine={false}
          axisLine={false}
          minTickGap={24}
          tickFormatter={formatAxisTick}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={48}
          tickFormatter={formatAxisTick}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Line
          type="monotone"
          dataKey={yKey}
          stroke="var(--chart-1)"
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    );
  }

  if (displayType === "bar") {
    return (
      <BarChart data={chart.data} margin={{ left: 4, right: 12, top: 8 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey={xKey}
          tickLine={false}
          axisLine={false}
          minTickGap={16}
          tickFormatter={formatAxisTick}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={48}
          tickFormatter={formatAxisTick}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey={yKey} fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
      </BarChart>
    );
  }

  return (
    <PieChart>
      <ChartTooltip content={<ChartTooltipContent nameKey={labelKey} />} />
      <Pie
        data={chart.data}
        dataKey={valueKey}
        nameKey={labelKey}
        innerRadius="45%"
        outerRadius="80%"
        paddingAngle={2}
        strokeWidth={0}
      >
        {chart.data.map((entry, index) => (
          <Cell
            key={String(entry[labelKey] ?? index)}
            fill={CHART_COLORS[index % CHART_COLORS.length]}
          />
        ))}
      </Pie>
    </PieChart>
  );
}
