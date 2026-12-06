import { infiniteQueryOptions } from "@tanstack/react-query";

import { auditService } from "./audit.service";

export const auditKeys = {
  all: ["organization", "audit"] as const,
  list: (area: string | null) => [...auditKeys.all, area ?? "all"] as const,
};

export const auditQueries = {
  /** Newest-first workspace changes, one cursor page at a time. */
  list: (area: string | null) =>
    infiniteQueryOptions({
      queryKey: auditKeys.list(area),
      queryFn: ({ pageParam }) =>
        auditService.list({
          area: area ?? undefined,
          cursor: pageParam ?? undefined,
        }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (last) => last.nextCursor ?? undefined,
    }),
};
