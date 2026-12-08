"use client";

import { DatePicker } from "@/components/ui/date-picker";

import { Segmented } from "@/features/automation/components/segmented";
import {
  CHART_RANGE_MODE_OPTIONS,
  MAX_CHART_RANGE_DAYS,
} from "@/features/automation/constants/chart-range";
import { useChartRange } from "@/features/automation/hooks/use-chart-range";
import { keyToPickedDay } from "@/features/automation/utils/chart-range";

const DAY_MS = 86_400_000;

/**
 * Date range for an automation chart: quick ranges, or two days picked on a
 * calendar (both included). Reads and writes the URL through
 * `useChartRange`, the same state the chart's query reads.
 */
export function ChartRangePicker() {
  const { mode, days, selectMode, pickFrom, pickTo } = useChartRange();
  const first = keyToPickedDay(days.from);
  const last = keyToPickedDay(days.to);
  const today = new Date();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Segmented
        label="Date range"
        value={mode}
        options={CHART_RANGE_MODE_OPTIONS}
        onChange={selectMode}
      />
      {mode === "custom" ? (
        <div
          role="group"
          aria-label="Custom date range"
          className="flex items-center gap-2"
        >
          <div className="w-[150px]">
            <DatePicker
              date={first}
              placeholder="From date"
              disabledDates={(d) =>
                d > today ||
                (last
                  ? d > last ||
                    last.getTime() - d.getTime() >=
                      MAX_CHART_RANGE_DAYS * DAY_MS
                  : false)
              }
              setDate={pickFrom}
            />
          </div>
          <span className="text-xs text-muted-foreground">to</span>
          <div className="w-[150px]">
            <DatePicker
              date={last}
              placeholder="To date"
              disabledDates={(d) =>
                d > today ||
                (first
                  ? d < first ||
                    d.getTime() - first.getTime() >=
                      MAX_CHART_RANGE_DAYS * DAY_MS
                  : false)
              }
              setDate={pickTo}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
