import type { BuiltInDashboardId } from "../contracts";

/** The built-in pages: one page each, free, never counted against the limit. */
export const BUILT_IN_IDS: readonly BuiltInDashboardId[] = [
  "overview",
  "engagement",
  "conversions",
  "retention",
];

export const isBuiltIn = (id: string): id is BuiltInDashboardId =>
  (BUILT_IN_IDS as readonly string[]).includes(id);

/** A short random id; `prefix` keeps ids readable in storage and URLs. */
export const makeId = (prefix: string) =>
  `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
