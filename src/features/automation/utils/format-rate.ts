/** A percentage as the report writes it: "16%", "12.5%", "-" when unknown. */
export const formatRate = (v: number | null): string => {
  if (v === null || !Number.isFinite(v)) return "-";
  const r = Math.round(v * 10) / 10;
  return `${Number.isInteger(r) ? String(r) : r.toFixed(1)}%`;
};
