import {
  formatCount,
  formatPercent,
  formatRatioAsPercent,
  formatUsd,
  MISSING,
} from "@/shared/utils/number-format";

/**
 * Display helpers for the saved-report header tiles. A field the record does
 * not carry shows as "-", never as 0: a report built on a campaign row has no
 * recipient, open, click or revenue fields, and "0%" reads as a real result.
 */

export const asNumber = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim().length > 0) {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

const asString = (v: unknown): string => (typeof v === "string" ? v : "");

/** Rates arrive either as a 0..1 ratio or as a 0..100 percent. */
export const formatRate = (v: unknown): string => {
  const n = asNumber(v);
  if (n === null) return MISSING;
  return n >= 0 && n <= 1 ? formatRatioAsPercent(n) : formatPercent(n);
};

/** First candidate that is a usable date; "-" only when none is. */
export const formatFirstDate = (...candidates: unknown[]): string => {
  for (const v of candidates) {
    const raw = asString(v).trim();
    if (raw.length > 0) {
      const d = new Date(raw);
      return Number.isNaN(d.getTime()) ? raw : d.toLocaleDateString();
    }
    const n = asNumber(v);
    if (n !== null) {
      const d = new Date(n);
      if (!Number.isNaN(d.getTime())) return d.toLocaleDateString();
    }
  }
  return MISSING;
};

export const formatMoney = (v: unknown): string => {
  if (typeof v === "string" && v.trim().length > 0 && asNumber(v) === null) {
    return v;
  }
  return formatUsd(asNumber(v));
};

export const formatRecipients = (...candidates: unknown[]): string => {
  for (const v of candidates) {
    const n = asNumber(v);
    if (n !== null) return formatCount(n);
  }
  return MISSING;
};
