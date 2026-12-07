import { useCallback, useMemo, useState } from "react";
import type { MouseHandlerDataParam } from "recharts/types/synchronisation/types";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type {
  DragRange,
  PerformancePoint,
  ShadedDays,
} from "../types/performance-chart";
import {
  chartIndex,
  type DayWindow,
  type IsDayInWindowParams,
  windowDayRange,
  windowFromIndices,
} from "../utils/chart-window";
import { dragShade, moveDrag } from "../utils/performance-drag";

export interface UseChartWindowDragParams {
  data: PerformancePoint[];
  selected: IsDayInWindowParams;
  onSelectWindow: (window: DayWindow) => void;
}

export interface ChartWindowDrag {
  /** Days to shade: the live drag, else the window already selected. */
  shaded: ShadedDays | null;
  onMouseDown: (state: MouseHandlerDataParam) => void;
  onMouseMove: (state: MouseHandlerDataParam) => void;
  onMouseUp: () => void;
  onMouseLeave: () => void;
}

/**
 * Pointer logic for picking a window on the per-day chart. A click is a drag
 * that never moved (anchor === current), so it selects one day.
 */
export function useChartWindowDrag({
  data,
  selected,
  onSelectWindow,
}: UseChartWindowDragParams): ChartWindowDrag {
  const [drag, setDrag] = useState<DragRange | null>(null);

  const onMouseDown = useCallback((state: MouseHandlerDataParam) => {
    const index = chartIndex(state?.activeTooltipIndex);
    if (index !== null) setDrag({ anchor: index, current: index });
  }, []);

  const onMouseMove = useCallback((state: MouseHandlerDataParam) => {
    const index = chartIndex(state?.activeTooltipIndex);
    if (index === null) return;
    setDrag((d) => moveDrag(d, index));
  }, []);

  const onMouseUp = useStableCallback(() => {
    if (!drag) return;
    setDrag(null);
    const window = windowFromIndices(data, drag.anchor, drag.current);
    if (window) onSelectWindow(window);
  });

  const onMouseLeave = useCallback(() => setDrag(null), []);

  const { from, to } = selected;
  const shaded = useMemo(
    () => (drag ? dragShade(data, drag) : windowDayRange(data, { from, to })),
    [data, drag, from, to]
  );

  return { shaded, onMouseDown, onMouseMove, onMouseUp, onMouseLeave };
}
