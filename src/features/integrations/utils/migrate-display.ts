import type {
  MigrateCollection,
  MigrateCollectionKind,
  MigratePreviewRow,
  MigrateSettings,
} from "../contracts";

/* How the setup wizard lays out what a source holds and what was saved.
 * Pure: no React, no network. */

const KIND_LABEL: Record<MigrateCollectionKind, string> = {
  audience: "Audiences",
  list: "Lists",
  segment: "Segments",
  tag: "Tags",
  publication: "Publications",
  stage: "Stages",
  object: "Objects",
};

export interface CollectionGroup {
  kind: MigrateCollectionKind;
  label: string;
  items: MigrateCollection[];
}

/** Collections grouped by kind, in the source's order within each group. */
export function groupCollections(
  collections: readonly MigrateCollection[]
): CollectionGroup[] {
  const groups = new Map<MigrateCollectionKind, MigrateCollection[]>();
  for (const c of collections) {
    const g = groups.get(c.kind);
    if (g) g.push(c);
    else groups.set(c.kind, [c]);
  }
  return [...groups.entries()].map(([kind, items]) => ({
    kind,
    label: KIND_LABEL[kind],
    items,
  }));
}

/** How many rows a long list shows before "Show more". */
export const LIST_PAGE = 100;

/** The first `limit` collections across groups, keeping the grouping. */
export function capGroups(
  groups: readonly CollectionGroup[],
  limit: number
): CollectionGroup[] {
  const out: CollectionGroup[] = [];
  let left = limit;
  for (const g of groups) {
    if (left <= 0) break;
    const items = g.items.slice(0, left);
    left -= items.length;
    out.push({ ...g, items });
  }
  return out;
}

const SCHEDULE_LABEL: Record<MigrateSettings["schedule"], string> = {
  once: "runs once",
  hourly: "runs every hour",
  daily: "runs every day",
};

const DUPLICATE_LABEL: Record<MigrateSettings["duplicates"], string> = {
  fill_empty: "fills in blanks",
  update: "updates existing contacts",
  skip: "skips existing contacts",
};

/** One line for the saved settings, beside "Edit import settings". */
export function settingsSummary(s: MigrateSettings): string {
  const what =
    s.selection.mode === "all"
      ? "Everything"
      : `${s.selection.collectionIds.length} chosen`;
  const mapped = s.fieldMap.filter((m) => m.target !== null).length;
  const fields = `${mapped} ${mapped === 1 ? "field" : "fields"} mapped`;
  return `${what}, ${fields}, ${DUPLICATE_LABEL[s.duplicates]}, ${SCHEDULE_LABEL[s.schedule]}.`;
}

/**
 * Keys for preview rows, which carry no id: who the row is, with a counter
 * only when two rows read the same.
 */
export interface KeyedPreviewRow {
  key: string;
  row: MigratePreviewRow;
}

export function keyedPreviewRows(
  rows: readonly MigratePreviewRow[]
): KeyedPreviewRow[] {
  const seen = new Map<string, number>();
  return rows.map((row) => {
    const base = `${row.wallet ?? ""}|${row.email ?? ""}|${row.name ?? ""}`;
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return { key: n === 0 ? base : `${base}#${n}`, row };
  });
}
