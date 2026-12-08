"use client";

import dynamic from "next/dynamic";

import { Skeleton } from "@/components/ui/skeleton";

import type { PerformanceChartProps } from "./performance-chart";

const PerformanceChart = dynamic(
  () => import("./performance-chart").then((m) => m.PerformanceChart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-full w-full rounded-xl" />,
  }
);

/** Recharts-backed chart, loaded on demand into its fixed-height parent. */
export function PerformanceChartLazy(props: PerformanceChartProps) {
  return <PerformanceChart {...props} />;
}
