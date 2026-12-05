"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

import {
  type EntryFilters,
  readEntryFilters,
  writeEntryFilters,
} from "@/features/automation/utils/entry-filters";

/**
 * The entries-table filters, stored in the URL. The URL is the only copy, so
 * a filtered view survives a reload and can be shared as a link, and Back
 * does not replay every chip click (`replace`, not `push`).
 */
export function useEntryFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ?? "";

  const filters = useMemo(
    () => readEntryFilters(new URLSearchParams(search)),
    [search]
  );

  const setFilters = useCallback(
    (next: EntryFilters) => {
      const qs = writeEntryFilters(next, search).toString();
      if (qs === search) return;
      router.replace(qs ? `${pathname}?${qs}` : (pathname ?? ""), {
        scroll: false,
      });
    },
    [pathname, router, search]
  );

  return { filters, setFilters };
}
