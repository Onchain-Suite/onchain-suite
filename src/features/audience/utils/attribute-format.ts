import { formatDateTime } from "@/lib/date";

import { shortenWallet } from "@/audience/utils/contact-identity";

const ISO_DATE_LIKE = /^\d{4}-\d{2}-\d{2}(T|\s|$)/;
const HEX_ADDRESS_LIKE = /^0x[a-fA-F0-9]{40,}$/;

export function isAddressLike(value: unknown): value is string {
  return typeof value === "string" && HEX_ADDRESS_LIKE.test(value.trim());
}

/**
 * Format an arbitrary attribute value by type: booleans → Yes/No, numbers →
 * locale strings, ISO dates → locale date-times, addresses → shortened,
 * arrays/objects → readable fallbacks. Unknown values are stringified rather
 * than hidden.
 */
export function formatAttributeValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") {
    return Number.isFinite(value) ? value.toLocaleString() : String(value);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) return "";
    if (isAddressLike(trimmed)) return shortenWallet(trimmed);
    if (ISO_DATE_LIKE.test(trimmed)) {
      const formatted = formatDateTime(trimmed);
      if (formatted.length > 0) return formatted;
    }
    return trimmed;
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => formatAttributeValue(item))
      .filter((item) => item.length > 0)
      .join(", ");
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/**
 * Format a USD amount for compact table/summary cells. Whole dollars (no cents)
 * to match the on-chain value cards elsewhere in the audience UI.
 */
export function formatUsd(value: number): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `$${Math.round(value)}`;
  }
}

/** "as of 3 Nov 2026" for a freshness stamp; null when there is none. */
export function formatAsOf(asOf: string | null): string | null {
  if (!asOf) return null;
  const d = new Date(asOf);
  if (!Number.isFinite(d.getTime())) return null;
  return `as of ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;
}
