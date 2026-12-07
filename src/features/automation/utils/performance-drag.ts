import type {
  DragRange,
  PerformancePoint,
  ShadedDays,
} from "../types/performance-chart";

/** Drag state after the pointer moves over `index`; unchanged when it cannot. */
export const moveDrag = (
  drag: DragRange | null,
  index: number
): DragRange | null =>
  drag && drag.current !== index ? { ...drag, current: index } : drag;

/** Days covered by a drag, whichever way it was dragged. Off-data ends are undefined. */
export const dragShade = (
  data: readonly Pick<PerformancePoint, "date">[],
  drag: DragRange
): ShadedDays => ({
  first: data[Math.min(drag.anchor, drag.current)]?.date,
  last: data[Math.max(drag.anchor, drag.current)]?.date,
});
