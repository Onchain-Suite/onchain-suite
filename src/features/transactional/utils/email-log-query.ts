/* The Message log's filters as the `GET /emails` query. Pure. */

import type {
  EmailEnvironment,
  EmailListFilters,
  EmailStatus,
} from "../contracts";

/** Rows per page. The backend caps `limit`; 50 fills a screen without a long wait. */
export const EMAIL_PAGE_SIZE = 50;

export interface EmailLogFilterInput {
  status: EmailStatus | "";
  environment: EmailEnvironment | "";
  /** `YYYY-MM-DD` from a date input, in the viewer's timezone. */
  from: string;
  to: string;
  wallet: string;
  /** A template id (draft T4); empty for any. */
  template: string;
}

export const EMPTY_FILTERS: EmailLogFilterInput = {
  status: "",
  environment: "",
  from: "",
  to: "",
  wallet: "",
  template: "",
};

/** A `YYYY-MM-DD` day as a local Date at the given clock time, or null. */
function localDay(day: string, endOfDay: boolean): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day.trim());
  if (!m) return null;
  const d = endOfDay
    ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999)
    : new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
  // `new Date(2026, 1, 30)` rolls into March: a day that does not exist is no
  // filter at all rather than a different one.
  if (d.getDate() !== Number(m[3])) return null;
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * The filter bar as the API's filters. Days are the viewer's own: "from the
 * 3rd" starts at their midnight and "to the 5th" runs to the end of their
 * 5th, sent as UTC instants. Empty fields are left out, never sent blank.
 */
export function toListFilters(input: EmailLogFilterInput): EmailListFilters {
  const filters: EmailListFilters = {};
  if (input.status) filters.status = input.status;
  if (input.environment) filters.environment = input.environment;
  const from = input.from ? localDay(input.from, false) : null;
  const to = input.to ? localDay(input.to, true) : null;
  if (from) filters.created_after = from.toISOString();
  if (to) filters.created_before = to.toISOString();
  const wallet = input.wallet.trim();
  if (wallet) filters.wallet = wallet;
  if (input.template) filters.template = input.template;
  return filters;
}

/** True when any filter narrows the list (so "nothing here" means "no match"). */
export const hasFilters = (input: EmailLogFilterInput): boolean =>
  Object.keys(toListFilters(input)).length > 0;

/**
 * The query string of `GET /emails` for one page. Keys follow the API's own
 * snake_case, in a fixed order so the same filters are the same URL.
 */
export function buildEmailListQuery(
  filters: EmailListFilters,
  cursor?: string | null,
  limit: number = EMAIL_PAGE_SIZE
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  if (cursor) params.set("cursor", cursor);
  const keys: (keyof EmailListFilters)[] = [
    "status",
    "environment",
    "created_after",
    "created_before",
    "tag",
    "wallet",
    "template",
  ];
  for (const k of keys) {
    const v = filters[k]?.trim();
    if (v) params.set(k, v);
  }
  return params;
}
