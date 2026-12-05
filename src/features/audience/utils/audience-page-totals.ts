import type { ContactSortDir } from "../types/audience-page";

/** A finite number, or undefined for anything else (never a fabricated 0). */
export const finiteNumber = (v: unknown): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;

interface TotalsOverview {
  total?: unknown;
  withWallet?: unknown;
}

interface ContactTotalsInput {
  meta: Record<string, unknown> | null | undefined;
  overview: TotalsOverview | undefined;
  rowCount: number;
  pageSize: number;
}

export interface ContactTotals {
  totalItems: number;
  totalPages: number;
  total: number;
  withWallet: number;
}

/**
 * Prefer the meta count, then the overview total, then the visible rows. The
 * page count is derived from whichever total we trust so Prev/Next always
 * appears when there are more contacts than one page - even if the profiles
 * endpoint omits `meta.totalPages`.
 */
export function resolveContactTotals({
  meta,
  overview,
  rowCount,
  pageSize,
}: ContactTotalsInput): ContactTotals {
  const totalItems =
    finiteNumber(meta?.totalItems) ?? finiteNumber(overview?.total) ?? rowCount;
  const totalPages = Math.max(
    1,
    finiteNumber(meta?.totalPages) ?? Math.ceil(totalItems / pageSize)
  );
  return {
    totalItems,
    totalPages,
    total: finiteNumber(overview?.total) ?? totalItems,
    withWallet: finiteNumber(overview?.withWallet) ?? 0,
  };
}

/** The Lifetime sort cycles desc, asc, then off (the default order). */
export function nextSortDir(
  prev: ContactSortDir | null
): ContactSortDir | null {
  if (prev === "desc") return "asc";
  if (prev === "asc") return null;
  return "desc";
}

/** Import/export jobs poll only while queued or processing. */
export function isJobPolling(state: unknown): boolean {
  return state === "queued" || state === "processing";
}

/** A wallet sync is settled once it completed or failed. */
export function isSyncSettled(state: unknown): boolean {
  return state === "completed" || state === "failed";
}

/** Job progress as a whole percentage clamped to 0-100. */
export function progressPercent(raw: unknown): number {
  return Math.min(100, Math.max(0, Math.round(Number(raw ?? 0))));
}
