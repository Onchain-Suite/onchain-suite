import type { FilterChip } from "@/components/page/filter-chips";

import { LOOPS_FILTERS, type LoopsFilter } from "../constants/loops-list";
import { LOOP_STATUS_LABEL } from "./loop-rows";

/** Per-status totals by chip key; a missing key is a total that could not be read. */
export type LoopsCounts = Partial<Record<LoopsFilter, number>>;

/** The status chips. An unread count stays undefined (shown as "-"), never 0. */
export function buildLoopChips(
  counts: LoopsCounts | undefined
): FilterChip<LoopsFilter>[] {
  return LOOPS_FILTERS.map((f) => ({
    key: f,
    label: f === "all" ? "All" : LOOP_STATUS_LABEL[f],
    count: counts?.[f],
  }));
}
