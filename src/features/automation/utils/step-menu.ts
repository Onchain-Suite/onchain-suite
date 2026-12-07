import { COLUMNS_MIN_ITEMS, PAGE_SIZE } from "@/automation/constants/step-menu";
import type { StepMenuGroup } from "@/automation/types/step-menu";

/** Groups reduced to the options matching the query; empty groups are dropped. */
export function filterGroups(
  groups: StepMenuGroup[],
  q: string
): StepMenuGroup[] {
  const query = q.trim().toLowerCase();
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter((i) =>
        `${i.label} ${i.hint}`.toLowerCase().includes(query)
      ),
    }))
    .filter((g) => g.items.length > 0);
}

/** Flat index of each group's first option. */
export function groupStarts(groups: StepMenuGroup[]): number[] {
  return groups.map((_, gi) =>
    groups.slice(0, gi).reduce((n, g) => n + g.items.length, 0)
  );
}

/** Which group the flat option index `n` falls in (0 when there are none). */
export const groupIndexOf = (starts: number[], n: number) =>
  starts.reduce((g, st, i) => (st <= n ? i : g), 0);

export interface PageModel {
  paged: boolean;
  pageCount: number;
  page: number;
  pageStart: number;
  /** Exclusive end of the shown range. */
  pageEnd: number;
}

/** Pagination is on only once there is more than one page to show. */
export function pageModel(
  paginate: boolean,
  total: number,
  at: number
): PageModel {
  const paged = paginate && total > PAGE_SIZE;
  const pageCount = paged ? Math.ceil(total / PAGE_SIZE) : 1;
  const page = paged ? Math.min(pageCount - 1, Math.floor(at / PAGE_SIZE)) : 0;
  const pageStart = page * PAGE_SIZE;
  const pageEnd = paged ? Math.min(total, pageStart + PAGE_SIZE) : total;
  return { paged, pageCount, page, pageStart, pageEnd };
}

/** Whether option `n` is on the shown page (always, when not paged). */
export const isInPage = (pages: PageModel, n: number) =>
  !pages.paged || (n >= pages.pageStart && n < pages.pageEnd);

/** Columns suit the one-glance list, never the paged one. */
export function showColumns(groups: StepMenuGroup[], paged: boolean) {
  return (
    !paged &&
    groups.length > 1 &&
    groups.reduce((n, g) => n + g.items.length, 0) > COLUMNS_MIN_ITEMS
  );
}

/** First option index of page `p`, with `p` clamped into range. */
export const pageStartIndex = (p: number, pageCount: number) =>
  Math.max(0, Math.min(pageCount - 1, p)) * PAGE_SIZE;

export interface NavState {
  at: number;
  flatLength: number;
  pages: PageModel;
  columns: boolean;
  starts: number[];
  /** Option count of each shown group. */
  sizes: number[];
}

/**
 * Highlight position after a navigation key, or null when the key does not
 * navigate here (Enter, other keys, or left/right with nothing to jump).
 */
export function navigatedAt(key: string, s: NavState): number | null {
  if (key === "ArrowDown") return Math.min(s.flatLength - 1, s.at + 1);
  if (key === "ArrowUp") return Math.max(0, s.at - 1);
  const horizontal = key === "ArrowRight" || key === "ArrowLeft";
  if (!horizontal) return null;
  const step = key === "ArrowRight" ? 1 : -1;
  if (s.pages.paged)
    return pageStartIndex(s.pages.page + step, s.pages.pageCount);
  if (!s.columns || s.sizes.length <= 1) return null;
  const g = groupIndexOf(s.starts, s.at);
  const to = Math.max(0, Math.min(s.sizes.length - 1, g + step));
  return Math.min(
    s.starts[to] + (s.at - s.starts[g]),
    s.starts[to] + s.sizes[to] - 1
  );
}
