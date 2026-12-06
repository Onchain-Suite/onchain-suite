interface SparkPath {
  line: string;
  area: string;
}

/**
 * The SVG paths for a small trend line in a w x h box: the line, and the area
 * under it. The floor sits a little below the lowest point so a flat-ish
 * series still reads as a line, never below zero.
 */
export function sparkPath(values: number[], w: number, h: number): SparkPath {
  const hi = Math.max(...values, 1);
  const lo = Math.min(...values);
  const min = Math.max(0, lo - (hi - lo) * 0.6);
  const span = hi - min || 1;
  const line = values
    .map((v, i) => {
      const x = (i / Math.max(values.length - 1, 1)) * w;
      const y = h - 4 - ((v - min) / span) * (h - 10);
      return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  return { line, area: `${line} L${w} ${h} L0 ${h} Z` };
}
