import type { ChartData, ChartKind } from "../contracts";
import { CardEmpty } from "./analytics-card";
import { MetricChart } from "./metric-chart";

interface ResolvedChartProps {
  data: ChartData;
  chart: ChartKind;
  className?: string;
}

/** Honest empty, or the chart, from already-resolved data. */
export function ResolvedChart({ data, chart, className }: ResolvedChartProps) {
  if (data.emptyReason || data.rows.length === 0) {
    return (
      <CardEmpty
        reason={data.emptyReason ?? "Nothing to show for this period yet."}
      />
    );
  }
  return <MetricChart data={data} chart={chart} className={className} />;
}
