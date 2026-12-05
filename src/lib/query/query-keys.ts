/**
 * Every React Query key in the app starts with one of these domains. The
 * module augmentation below makes TanStack type every `queryKey` and
 * `mutationKey` as `[QueryDomain, ...rest]`, so a key with a typo'd or
 * unregistered first segment fails `tsc`.
 *
 * Keys are built by each service's key factory and `queryOptions`
 * (CLAUDE.md Section 3), never as inline literals in components: one
 * endpoint, one key, one cache entry.
 */
export const QUERY_DOMAINS = [
  "account",
  "analytics",
  "audience",
  "automations",
  "billing",
  "campaigns",
  "chains",
  "channels",
  "cities",
  "contract-interface",
  "countries",
  "dashboard",
  "developer",
  "discord",
  "email-editor",
  "emails-api",
  "events",
  "forms",
  "get-started",
  "home",
  "inbox",
  "integrations",
  "intelligence",
  "lists",
  "notifications",
  "onboarding",
  "organization",
  "palette",
  "project-settings",
  "reports",
  "security-status",
  "sender-identities",
  "settings",
  "states",
  "templates",
] as const;

export type QueryDomain = (typeof QUERY_DOMAINS)[number];

export type AppQueryKey = readonly [QueryDomain, ...ReadonlyArray<unknown>];

declare module "@tanstack/react-query" {
  interface Register {
    queryKey: AppQueryKey;
    mutationKey: AppQueryKey;
  }
}
