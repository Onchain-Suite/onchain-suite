"use client";

import { useQueryStates } from "nuqs";
import { useCallback } from "react";

import type { LoopsFilter } from "../constants/loops-list";
import { loopsParsers } from "../constants/loops-params";

export interface LoopsParams {
  filter: LoopsFilter;
  search: string;
  page: number;
  /** Replaces history; starts back at page 1. */
  setFilter: (filter: LoopsFilter) => void;
  /** Replaces history; starts back at page 1. */
  setSearch: (search: string) => void;
  /** Pushes history, so Back returns to the previous page. */
  setPage: (page: number) => void;
}

/**
 * The Loops list's status filter, search and page, kept in the URL. A bad
 * value in the URL falls back to its default (see `loopsParsers`). Changing
 * the filter or the search resets the page in the same update.
 */
export function useLoopsParams(): LoopsParams {
  const [{ status, q, page }, setParams] = useQueryStates(loopsParsers);
  const setFilter = useCallback(
    (next: LoopsFilter) =>
      setParams({ status: next, page: null }, { history: "replace" }),
    [setParams]
  );
  const setSearch = useCallback(
    (next: string) =>
      setParams({ q: next || null, page: null }, { history: "replace" }),
    [setParams]
  );
  const setPage = useCallback(
    (next: number) => setParams({ page: next }, { history: "push" }),
    [setParams]
  );
  return { filter: status, search: q, page, setFilter, setSearch, setPage };
}
