"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { auditQueries } from "../audit.queries";
import type { AuditEntry } from "../audit.service";
import { type AuditView, resolveAuditView } from "../utils/audit-format";

/** The audit trail: area filter, pages of entries, retry and load-more. */
export function useAuditLog() {
  const [area, setArea] = useState<string | null>(null);

  const query = useInfiniteQuery({
    ...auditQueries.list(area),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const entries = useMemo<AuditEntry[]>(
    () => query.data?.pages.flatMap((p) => p.items) ?? [],
    [query.data]
  );
  const areas = query.data?.pages[0]?.areas ?? [];
  const view: AuditView = resolveAuditView(
    query.isPending,
    query.isError,
    entries.length
  );

  const retry = useStableCallback(() => query.refetch());
  const loadMore = useStableCallback(() => query.fetchNextPage());

  return {
    area,
    setArea,
    areas,
    entries,
    view,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    retry,
    loadMore,
  };
}
