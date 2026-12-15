"use client";

import { useQueryStates } from "nuqs";

import { trendViewParsers } from "@/automation/constants/trend-view";

/**
 * The trend card's filters, kept in the URL (`trendKind`, `trendGroup`) like
 * its date range, so an isolated view survives a reload and can be shared.
 */
export function useTrendView() {
  const [{ trendKind, trendGroup }, setState] = useQueryStates(
    trendViewParsers,
    { history: "replace", scroll: false }
  );
  return {
    kind: trendKind,
    group: trendGroup,
    setKind: (value: typeof trendKind) =>
      setState({ trendKind: value }).catch(() => undefined),
    setGroup: (value: typeof trendGroup) =>
      setState({ trendGroup: value }).catch(() => undefined),
  };
}
