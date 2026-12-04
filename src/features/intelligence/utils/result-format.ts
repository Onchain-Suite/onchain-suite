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
  if (typeof value === "number") return value.toLocaleString();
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

export const formatCompactNumber = (value: unknown) => {
  const numericValue = asNumber(value);
  if (numericValue === null) return asDisplayText(value);
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: numericValue >= 100 ? 0 : 2,
  }).format(numericValue);
};

export const formatUsdValue = (value: unknown) => {
  const numericValue = asNumber(value);
  if (numericValue === null) return asDisplayText(value);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: numericValue >= 100 ? 0 : 2,
  }).format(numericValue);
};

export const formatPercentValue = (value: unknown) => {
  const numericValue = asNumber(value);
  if (numericValue === null) return asDisplayText(value);
  const normalized =
    numericValue > 0 && numericValue <= 1 ? numericValue * 100 : numericValue;
  return `${normalized.toFixed(normalized >= 10 ? 1 : 2)}%`;
};

export const formatTimestamp = (value: unknown) => {
  if (typeof value !== "string" && typeof value !== "number") {
    return asDisplayText(value);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return asDisplayText(value);
  return date.toLocaleString();
};
