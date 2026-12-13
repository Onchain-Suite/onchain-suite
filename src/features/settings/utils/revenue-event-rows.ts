import type {
  RevenueEventIssue,
  RevenueEventSetting,
} from "@/settings/utils/project-value";

/** One editable row of the revenue events editor. */
export interface RevenueEventDraftRow {
  /** Stable React key: `saved-<i>` from the server, `new-<n>` when added. */
  id: string;
  eventName: string;
  amountField: string;
}

/** The saved events as editable rows; an unset amount field is "". */
export const toDraftRows = (
  events: readonly RevenueEventSetting[] | undefined
): RevenueEventDraftRow[] =>
  (events ?? []).map((e, i) => ({
    id: `saved-${i}`,
    eventName: e.eventName,
    amountField: e.amountField ?? "",
  }));

export const appendBlankRow = (
  rows: RevenueEventDraftRow[],
  id: string
): RevenueEventDraftRow[] => [...rows, { id, eventName: "", amountField: "" }];

export type RevenueEventRowPatch = Partial<
  Pick<RevenueEventDraftRow, "eventName" | "amountField">
>;

export const patchRowById = (
  rows: RevenueEventDraftRow[],
  id: string,
  patch: RevenueEventRowPatch
): RevenueEventDraftRow[] =>
  rows.map((r) => (r.id === id ? { ...r, ...patch } : r));

export const removeRowById = (
  rows: RevenueEventDraftRow[],
  id: string
): RevenueEventDraftRow[] => rows.filter((r) => r.id !== id);

export interface RevenueEventRowErrors {
  eventName?: string;
  amountField?: string;
}

export interface IndexedRevenueEventIssues {
  /** Messages by row index; the first issue for a field wins. */
  byRow: Record<number, RevenueEventRowErrors>;
  /** The list-level message ("At most 50 revenue events"), if any. */
  list: string | undefined;
}

/** Group the validator's issues by row so each row reads its own errors. */
export function indexRevenueEventIssues(
  issues: readonly RevenueEventIssue[]
): IndexedRevenueEventIssues {
  const byRow: Record<number, RevenueEventRowErrors> = {};
  let list: string | undefined;
  for (const issue of issues) {
    if (issue.field === "list") {
      list ??= issue.message;
      continue;
    }
    const row = (byRow[issue.index] ??= {});
    row[issue.field] ??= issue.message;
  }
  return { byRow, list };
}

/** Event names the project already sends, for the name input's suggestions. */
export const catalogEventNames = (
  catalog: { events?: ReadonlyArray<{ event: string }> } | undefined
): string[] => (catalog?.events ?? []).map((e) => e.event);
