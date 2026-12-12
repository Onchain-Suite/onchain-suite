export interface PerformancePoint {
  date: string;
  entries: number;
  completed: number;
}

/** An in-progress drag across the chart, as indices into the plotted days. */
export interface DragRange {
  anchor: number;
  current: number;
}

/** First and last plotted day to shade; either may be missing off the data. */
export interface ShadedDays {
  first: string | undefined;
  last: string | undefined;
}
