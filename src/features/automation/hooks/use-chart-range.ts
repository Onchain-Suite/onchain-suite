"use client";

import { useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";

import {
  chartRangeParsers,
  type ChartRangePreset,
} from "@/automation/constants/chart-range";
import {
  chartRangeDays,
  chartRangeQuery,
  pickedDayToKey,
  readChartRange,
} from "@/automation/utils/chart-range";

export type ChartRangeMode = ChartRangePreset | "custom";

/**
 * The date range of the automation charts, kept in the URL (`chartRange`,
 * `chartFrom`, `chartTo`) so a ranged view survives a reload and can be
 * shared. The picker and the chart's query both read it here, so nothing is
 * passed down between them.
 */
export function useChartRange() {
  const [state, setState] = useQueryStates(chartRangeParsers, {
    history: "replace",
    scroll: false,
  });
  const { chartRange, chartFrom, chartTo } = state;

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
