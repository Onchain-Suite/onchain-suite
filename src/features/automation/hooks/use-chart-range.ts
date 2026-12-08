"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

import {
  CHART_RANGE_PRESETS,
  CHART_RANGE_URL_KEYS as K,
  type ChartRangePreset,
  DEFAULT_CHART_RANGE_PRESET,
} from "@/features/automation/constants/chart-range";
import {
  chartRangeDays,
  chartRangeQuery,
  type ChartRangeUrlState,
  pickedDayToKey,
  readChartRange,
} from "@/features/automation/utils/chart-range";

export type ChartRangeMode = ChartRangePreset | "custom";

/**
 * The date range of the automation charts, kept in the URL (`chartRange`,
 * `chartFrom`, `chartTo`) so a ranged view survives a reload and can be
 * shared. The picker and the chart's query both read it here, so nothing is
 * passed down between them.
 */
export function useChartRange() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ?? "";
  const params = new URLSearchParams(search);
  const rawRange = params.get(K.range);
  const chartRange: ChartRangeMode =
    rawRange === "custom" ||
    (CHART_RANGE_PRESETS as readonly string[]).includes(rawRange ?? "")
      ? (rawRange as ChartRangeMode)
      : DEFAULT_CHART_RANGE_PRESET;
  const chartFrom = params.get(K.from);
  const chartTo = params.get(K.to);

  // Replace, not push: Back should not replay every range click.
  const setState = useCallback(
    async (next: ChartRangeUrlState) => {
      const qs = new URLSearchParams(search);
      qs.set(K.range, next.chartRange);
      for (const [key, value] of [
        [K.from, next.chartFrom],
        [K.to, next.chartTo],
      ] as const) {
        if (value) qs.set(key, value);
        else qs.delete(key);
      }
      const str = qs.toString();
      if (str === search) return;
      router.replace(str ? `${pathname}?${str}` : (pathname ?? ""), {
        scroll: false,
      });
    },
    [pathname, router, search]
  );

  const range = useMemo(
    () => readChartRange({ chartRange, chartFrom, chartTo }),
    [chartRange, chartFrom, chartTo]
  );
  const query = useMemo(() => chartRangeQuery(range), [range]);
  /** First and last day plotted: what the custom pickers show. */
  const days = useMemo(() => chartRangeDays(range), [range]);

  const setCustom = useCallback(
    (from: string, to: string) => {
      setState({ chartRange: "custom", chartFrom: from, chartTo: to }).catch(
        () => undefined
      );
    },
    [setState]
  );

  /** A preset; or "custom", which starts from the days already plotted. */
  const selectMode = useCallback(
    (mode: ChartRangeMode) => {
      if (mode === "custom") return setCustom(days.from, days.to);
      setState({ chartRange: mode, chartFrom: null, chartTo: null }).catch(
        () => undefined
      );
    },
    [days, setCustom, setState]
  );

  // A cleared picker keeps the range: a chart is never left without one.
  const pickFrom = useCallback(
    (date: Date | undefined) =>
      date ? setCustom(pickedDayToKey(date), days.to) : undefined,
    [days.to, setCustom]
  );
  const pickTo = useCallback(
    (date: Date | undefined) =>
      date ? setCustom(days.from, pickedDayToKey(date)) : undefined,
    [days.from, setCustom]
  );

  const mode: ChartRangeMode =
    range.kind === "preset" ? range.preset : "custom";

  return { range, query, days, mode, selectMode, pickFrom, pickTo };
}
