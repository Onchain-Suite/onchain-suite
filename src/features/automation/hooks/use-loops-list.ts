"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { automationListQueries } from "../automation-list.queries";
import { LOOPS_PER_PAGE } from "../constants/loops-list";
import {
  type LoopRow,
  pickLoops,
  readTotal,
  toLoopRow,
} from "../utils/loop-rows";
import { loopsPaging } from "../utils/loops-paging";
import { useLoopsParams } from "./use-loops-params";

/**
 * The Loops page the URL asks for: rows, total and the pager's state. Search
 * uses /automations/search (status filters don't apply mid-search); otherwise
 * the status drives the list endpoint. `enabled` is false while the Stats
 * view is up, so the list stands down.
 */
export function useLoopsList(enabled: boolean) {
  const { filter, search, page } = useLoopsParams();
  const query = useQuery({
    ...automationListQueries.list({ filter, search, page }, LOOPS_PER_PAGE),
    enabled,
  });
  const rows = useMemo(
    () =>
      pickLoops(query.data)
        .map(toLoopRow)
        .filter((r): r is LoopRow => r !== null),
    [query.data]
  );
  const total = useMemo(() => readTotal(query.data), [query.data]);
  const paging = loopsPaging({
    page,
    perPage: LOOPS_PER_PAGE,
    total,
    rowCount: rows.length,
  });
  // A later page can empty out under you (the last Loop on it deleted).
  const emptyLaterPage = !query.isFetching && rows.length === 0 && page > 1;
  const nothingYet =
    !query.isLoading &&
    !query.isError &&
    rows.length === 0 &&
    page === 1 &&
    !search &&
    filter === "all";
  return {
    rows,
    total,
    page,
    paging,
    emptyLaterPage,
    nothingYet,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
