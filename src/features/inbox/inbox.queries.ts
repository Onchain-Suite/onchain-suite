import { queryOptions } from "@tanstack/react-query";

import { inboxService, type ListThreadsParams } from "./inbox.service";

const THREADS_PAGE = { page: 1, limit: 100 } as const;

/** Params that identify a thread list (paging is fixed, so not in the key). */
export type InboxListParams = Omit<ListThreadsParams, "page" | "limit">;

export const inboxKeys = {
  all: ["inbox"] as const,
  /** Prefix of every thread-list query, for invalidation. */
  threadsAll: () => ["inbox", "threads"] as const,
  threads: (params: InboxListParams) => ["inbox", "threads", params] as const,
  unreadCount: () => ["inbox", "unread-count"] as const,
  /** Prefix of every thread-detail query, for invalidation. */
  threadAll: () => ["inbox", "thread"] as const,
  thread: (id: string | null) => ["inbox", "thread", id] as const,
};

/** Realtime pushes updates, so none of these refetch on focus or retry. */
export const inboxQueries = {
  threads: (params: InboxListParams) =>
    queryOptions({
      queryKey: inboxKeys.threads(params),
      retry: false,
      refetchOnWindowFocus: false,
      queryFn: () => inboxService.listThreads({ ...params, ...THREADS_PAGE }),
    }),

  unreadCount: () =>
    queryOptions({
      queryKey: inboxKeys.unreadCount(),
      retry: false,
      refetchOnWindowFocus: false,
      queryFn: () => inboxService.getUnreadCount(),
    }),

  /** Gate with `enabled: !!id` at the call site. */
  thread: (id: string | null) =>
    queryOptions({
      queryKey: inboxKeys.thread(id),
      retry: false,
      refetchOnWindowFocus: false,
      queryFn: () => (id ? inboxService.getThread(id) : Promise.resolve(null)),
    }),
};
