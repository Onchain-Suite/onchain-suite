"use client";

import dynamic from "next/dynamic";

import { Skeleton } from "@/components/ui/skeleton";

import type { StatsChartsGridProps } from "./stats-charts-grid";

const CHART_SKELETON_KEYS = ["c1", "c2", "c3", "c4", "c5"] as const;

/** Five cards the size of the real charts, so nothing shifts when Recharts lands. */
function StatsChartsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" aria-hidden="true">
      {CHART_SKELETON_KEYS.map((key) => (
        <Skeleton key={key} className="h-80 rounded-xl" />
      ))}
    </div>
  );
}

const StatsChartsGrid = dynamic(() => import("./stats-charts-grid"), {
  ssr: false,
  loading: StatsChartsSkeleton,
});

export function StatsCharts(props: StatsChartsGridProps) {
  return <StatsChartsGrid {...props} />;
}
