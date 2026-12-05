import {
  formatByKind,
  formatNumber,
  formatPercent,
  formatRatioAsPercent,
  formatTokenAmount,
  formatUsd,
  numberKindForColumn,
  scaleTokenBalance,
} from "@/shared/utils/number-format";

/**
 * Display formatting for structured agent / SQL results (moved out of the
 * query view so it can be tested without rendering it).
 */

export const asNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const normalized = value.replace(/[$,%\s,]/g, "");
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
};

// ISO 8601 date-times (e.g. 2026-07-12T05:55:31.554Z) as returned by the API.
const ISO_TIMESTAMP_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?$/;

export const asDisplayText = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "number") return formatTokenAmount(value);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" && ISO_TIMESTAMP_RE.test(value)) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed.toLocaleString();
  }
  // Objects/arrays would render as "[object Object]" - show something readable.
  if (typeof value === "object") {
    if (Array.isArray(value)) {
      return value.length === 0 ? "-" : `${value.length} items`;
    }
    const obj = value as Record<string, unknown>;
    if (Object.keys(obj).length === 0) return "-";
    const key = obj.key ?? obj.name ?? obj.label ?? obj.id;
    if (typeof key === "string") {
      return obj.count !== undefined && obj.count !== null
        ? `${key} (${String(obj.count)})`
        : key;
    }
    try {
      return JSON.stringify(value);
    } catch {
      return "-";
    }
  }
  return String(value);
};

export const truncateMiddle = (value: string, start = 8, end = 6) =>
  value.length <= start + end + 3
    ? value
    : `${value.slice(0, start)}...${value.slice(-end)}`;

export const asIdentifierText = (value: unknown) => {
  const text = asDisplayText(value);
  const normalized = text.trim();
  if (/^(0x[a-fA-F0-9]{8,}|[1-9A-HJ-NP-Za-km-z]{24,})$/.test(normalized)) {
    return truncateMiddle(normalized);
  }
  if (normalized.length > 24 && !normalized.includes(" ")) {
    return truncateMiddle(normalized);
  }
  return text;
};

/** Amounts in a result card: K/M/B from 1,000, size-aware digits below (dust stays visible). */
export const formatCompactNumber = (value: unknown) => {
  const numericValue = asNumber(value);
  if (numericValue === null) return asDisplayText(value);
  return Math.abs(numericValue) >= 1000
    ? formatNumber(numericValue, { compact: true })
    : formatTokenAmount(numericValue);
};

/** USD in a result card: always 2 dp (the old view dropped cents from $100 up). */
export const formatUsdValue = (value: unknown) => {
  const numericValue = asNumber(value);
  if (numericValue === null) return asDisplayText(value);
  return formatUsd(numericValue);
};

/** Whether a share column holds 0..1 ratios or 0..100 percents. */
export type ShareScale = "ratio" | "percent";

/**
 * Decide a share column's scale ONCE, from all its values. Deciding per value
 * (the old `v <= 1 ? v * 100 : v`) misread a 0.8% holder in a percent column
 * as 80%, and scaled bar widths against an unscaled maximum.
 */
export const shareScaleOf = (values: number[]): ShareScale => {
  const finite = values.filter((v) => Number.isFinite(v));
  return finite.length > 0 && finite.every((v) => v >= 0 && v <= 1)
    ? "ratio"
    : "percent";
};

/** A share as a percent, 1 dp, using the column's scale. */
export const formatPercentValue = (
  value: unknown,
  scale: ShareScale = "percent"
) => {
  const numericValue = asNumber(value);
  if (numericValue === null) return asDisplayText(value);
  return scale === "ratio"
    ? formatRatioAsPercent(numericValue)
    : formatPercent(numericValue);
};

/** A share on the 0..100 scale, for bar widths. */
export const shareAsPercent = (value: number, scale: ShareScale): number =>
  scale === "ratio" ? value * 100 : value;

export const formatTimestamp = (value: unknown) => {
  if (typeof value !== "string" && typeof value !== "number") {
    return asDisplayText(value);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return asDisplayText(value);
  return date.toLocaleString();
};

/**
 * A numeric table cell in its column's unit (`*_usd` as USD, `*_count` as a
 * count, ids verbatim). Non-numeric cells come back as null so the caller keeps
 * its own text rendering.
 */
export const formatNumericCell = (
  column: string,
  value: unknown,
  row?: Record<string, unknown>
): string | null => {
  const kind = numberKindForColumn(column);
  // A raw balance beside its `decimals` is base units: scale it, or 1.5 USDC
  // prints as 1,500,000 (map D19). Not when a `<column>_formatted` sibling
  // exists: that value is already scaled and is what the caller passed.
  const formattedSibling = row?.[`${column}_formatted`];
  const hasFormatted =
    (typeof formattedSibling === "string" && formattedSibling.trim() !== "") ||
    typeof formattedSibling === "number";
  if (
    kind === "token" &&
    row &&
    !hasFormatted &&
    !/_formatted$/i.test(column)
  ) {
    const decimals = row.decimals ?? row.contract_decimals;
    if (decimals !== undefined && decimals !== null) {
      const scaled = scaleTokenBalance(value, decimals);
      if (scaled !== null) return formatByKind(scaled, "token");
    }
  }
  const isNumeric =
    typeof value === "number" ||
    (typeof value === "string" &&
      /^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(value.trim()));
  if (!isNumeric) return null;
  return formatByKind(value, kind);
};
