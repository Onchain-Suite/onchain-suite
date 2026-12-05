export const isNum = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);

/** Unknown counts render as "-", never 0. */
export const fmtCount = (v?: number) => (isNum(v) ? v.toLocaleString() : "-");

/** Unknown percentages render as "-", never 0%. */
export const fmtPct = (v?: number) => (isNum(v) ? `${v.toFixed(1)}%` : "-");

const toDate = (d?: Date | string): Date | null => {
  const date = d instanceof Date ? d : d ? new Date(d) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

const WHEN_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export const fmtWhen = (d?: Date | string) => {
  const date = toDate(d);
  return date ? WHEN_FORMAT.format(date) : "-";
};

export const relTime = (d?: Date | string, now: number = Date.now()) => {
  const date = toDate(d);
  if (!date) return "";
  const secs = Math.round((now - date.getTime()) / 1000);
  if (secs < 60) return "just now";
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
};

/** A signed point delta such as "+6.4pt". */
export const fmtDeltaPts = (delta: number) =>
  `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}pt`;
