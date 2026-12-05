"use client";

import { useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { PAGE_SIZES } from "../components/contacts-table/contacts-table";
import type { ContactSortDir } from "../types/audience-page";
import { nextSortDir } from "../utils/audience-page-totals";

/**
 * The Contacts tab's view state: server page, page size, row selection and the
 * Lifetime sort. Changing the sort or page size jumps back to page 1 since
 * what is on each page changes entirely.
 */
export function useAudienceContactsView() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  // null = the backend's default order (estimated LTV, highest first,
  // unmeasured last; the API still calls this sort `healthScore`).
  const [sortDir, setSortDir] = useState<ContactSortDir | null>(null);

  const cycleSort = useStableCallback(() => {
    setSortDir(nextSortDir);
    setPage(1);
  });
  const changePageSize = useStableCallback((size: number) => {
    setPageSize(size);
    setPage(1);
  });
  const clearSelection = useStableCallback(() => setSelectedIds([]));

  return {
    page,
    setPage,
    pageSize,
    changePageSize,
    selectedIds,
    setSelectedIds,
    clearSelection,
    sortDir,
    cycleSort,
  };
}
