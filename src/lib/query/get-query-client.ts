import {
  defaultShouldDehydrateQuery,
  environmentManager,
  QueryClient,
} from "@tanstack/react-query";

/**
 * One QueryClient setup for the app, per the TanStack Query v5 Next.js App
 * Router guide (advanced-ssr): a fresh client per server request, a single
 * client in the browser.
 *
 * Defaults: fetch once and cache. Focus/reconnect refetch stays off - it was
 * hammering the API into 429s (CLAUDE.md Section 11).
 */
export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        retry: 1,
        // Above 0 so data prefetched on the server isn't refetched on mount.
        staleTime: 5 * 60 * 1000,
      },
      dehydrate: {
        // Stream pending server prefetches to the client instead of blocking
        // the Suspense boundary on them.
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === "pending",
        // Next.js redacts server errors itself and needs the real error to
        // detect dynamic rendering.
        shouldRedactErrors: () => false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/**
 * Server: always a new client, so one request's data never leaks into
 * another's. Browser: reuse one client, so React suspending during the first
 * render can't throw the cache away (why this isn't `useState`).
 */
export function getQueryClient() {
  if (environmentManager.isServer()) return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
