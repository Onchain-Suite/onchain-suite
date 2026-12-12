import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import { cn } from "@/lib/utils";

import { ChartCard } from "./chart-card";
import {
  CHART_HEIGHT,
  FUNNEL_CONFIG,
} from "@/automation/constants/report-charts";
import { useFunnelChartData } from "@/automation/hooks/use-report-chart-data";
import { formatCount } from "@/automation/utils/report-chart-format";

export interface DeliveryFunnelChartProps {
  delivered: number;
  opened: number;
  clicked: number;
}

const formatTick = (value: number) => formatCount(value);
const FUNNEL_MARGIN = { left: 4, right: 16 };
const BAR_RADIUS: [number, number, number, number] = [0, 4, 4, 0];

export function DeliveryFunnelChart({
  delivered,
  opened,
  clicked,
}: DeliveryFunnelChartProps) {
  const data = useFunnelChartData(delivered, opened, clicked);

  return (
    <ChartCard
      title="Delivery funnel"
      description="How many of the delivered emails were opened, then clicked."
      isEmpty={delivered === 0}
      emptyLabel="No messages delivered yet"
    >
      <ChartContainer
        config={FUNNEL_CONFIG}
        className={cn("aspect-auto w-full", CHART_HEIGHT)}
      >
        <BarChart data={data} layout="vertical" margin={FUNNEL_MARGIN}>
          <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
          <XAxis
            type="number"
            tickFormatter={formatTick}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="stage"
            width={72}
            tickLine={false}
            axisLine={false}
          />
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel />}
          />
          <Bar
            dataKey="value"
            fill="var(--color-value)"
            radius={BAR_RADIUS}
            barSize={22}
          />
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
