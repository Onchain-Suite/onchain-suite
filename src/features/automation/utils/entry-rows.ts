/**
 * Readers for `/stats/entries` and `/stats/entry-facets`. Prod still runs the
 * backend from before entry filters, so every new field may be missing:
 * a missing count reads as a dash (unknown), never 0, and a missing date reads as
 * no date rather than "Invalid Date".
 */
import { isJsonObject } from "@/lib/utils";

import type { EmailKind } from "@/automation/contracts";
import {
  asNullableNumber,
  asString,
  pickArray,
} from "@/automation/utils/coerce";
import { isEmailKind } from "@/automation/utils/entry-filters";
import {
  countOrNull,
  dateOrNull,
} from "@/automation/utils/entry-rows-primitives";

export type {
  FacetsView,
  WindowEmailKindsParams,
  WindowEmailKindsResult,
} from "@/automation/utils/entry-rows-facets";
export {
  EMPTY_FACETS,
  formatFacetCount,
  readEntryFacets,
  windowEmailKinds,
} from "@/automation/utils/entry-rows-facets";

export interface EntryRow {
  id: string;
  wallet: string;
  email: string;
  /** ISO, or null when the backend sent no usable date. */
  enrolledAt: string | null;
  outcome: string;
  /** Null when unknown: render "–", never $0. */
  revenue: number | null;
  path: string;
  emailKind: EmailKind | null;
  matchedEvent: { name: string; occurredAt: string | null } | null;
  /** Person view only; null when the backend did not group. */
  firstEnrolledAt: string | null;
  lastEnrolledAt: string | null;
  enrolments: number | null;
}

const readMatchedEvent = (raw: unknown): EntryRow["matchedEvent"] => {
  if (!isJsonObject(raw)) return null;
  const name = asString(raw.name).trim();
  if (!name) return null;
  return { name, occurredAt: dateOrNull(raw.occurredAt) };
};

/** One table row from one `/stats/entries` item; null for a non-object. */
export const readEntryRow = (raw: unknown, index = 0): EntryRow | null => {
  if (!isJsonObject(raw)) return null;
  const enrolledAt =
    dateOrNull(raw.enrolledAt) ??
    dateOrNull(raw.timestamp) ??
    dateOrNull(raw.at);
  const id =
    asString(raw.id) ||
    asString(raw.entryId) ||
    asString(raw.contactId) ||
    `row-${index}`;
  return {
    id,
    wallet: asString(raw.wallet) || "-",
    email: asString(raw.email) || "-",
    enrolledAt,
    outcome: asString(raw.outcome ?? raw.status) || "entered",
    revenue: asNullableNumber(raw.revenue),
    path: asString(raw.path) || "-",
    // An explicit null is the backend saying "unknown" (no contact, or an
    // encrypted address never classified): the `unknown` filter returns
    // exactly those rows, so label them the same. A missing field is the
    // older backend, which never classified anything.
    emailKind: isEmailKind(raw.emailKind)
      ? raw.emailKind
      : raw.emailKind === null
        ? "unknown"
        : null,
    matchedEvent: readMatchedEvent(raw.matchedEvent),
    firstEnrolledAt: dateOrNull(raw.firstEnrolledAt),
    lastEnrolledAt: dateOrNull(raw.lastEnrolledAt),
    enrolments: countOrNull(raw.enrolments),
  };
};

export interface EntryPage {
  rows: EntryRow[];
  page: number;
  totalPages: number | null;
  totalItems: number | null;
  /**
   * The backend echoed `meta.filters`, so it understood the filters. False on
   * the older backend, which ignores them and returns every entry.
   */
  filtersApplied: boolean;
  /** `meta.groupBy` echo; null on the older backend. */
  groupedBy: "entry" | "contact" | null;
}

/** One page of `/stats/entries`, whatever envelope it came in. */
export const readEntryPage = (payload: unknown): EntryPage => {
  const rows = pickArray(payload ?? [])
    .map((item, i) => readEntryRow(item, i))
    .filter((row): row is EntryRow => row !== null);
  const meta =
    isJsonObject(payload) && isJsonObject(payload.meta) ? payload.meta : null;
  return {
    rows,
    page: countOrNull(meta?.page) ?? 1,
    totalPages: countOrNull(meta?.totalPages),
    totalItems: countOrNull(meta?.totalItems),
    filtersApplied: meta !== null && isJsonObject(meta.filters),
    groupedBy:
      meta?.groupBy === "entry" || meta?.groupBy === "contact"
        ? meta.groupBy
        : null,
  };
};
