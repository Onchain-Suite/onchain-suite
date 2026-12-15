"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

import { TREND_VIEW_URL_KEYS as K } from "@/features/automation/constants/trend-view";
import type {
  TrendGroup,
  TrendKind,
} from "@/features/automation/utils/trend-view";

const KINDS: readonly TrendKind[] = ["all", "company", "nonCompany"];
const GROUPS: readonly TrendGroup[] = ["day", "month"];

/**
 * The trend card's filters, kept in the URL (`trendKind`, `trendGroup`) like
 * its date range, so an isolated view survives a reload and can be shared.
 */
export function useTrendView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ?? "";
  const params = new URLSearchParams(search);
  const rawKind = params.get(K.kind) as TrendKind | null;
  const rawGroup = params.get(K.group) as TrendGroup | null;
  const kind: TrendKind = rawKind && KINDS.includes(rawKind) ? rawKind : "all";
  const group: TrendGroup =
    rawGroup && GROUPS.includes(rawGroup) ? rawGroup : "day";

  // Replace, not push: Back should not replay every toggle click.
  const set = useCallback(
    (key: string, value: string, fallback: string) => {
      const qs = new URLSearchParams(search);
      if (value === fallback) qs.delete(key);
      else qs.set(key, value);
      const str = qs.toString();
      if (str === search) return;
      router.replace(str ? `${pathname}?${str}` : (pathname ?? ""), {
        scroll: false,
      });
    },
    [pathname, router, search]
  );

  return {
    kind,
    group,
    setKind: (value: TrendKind) => set(K.kind, value, "all"),
    setGroup: (value: TrendGroup) => set(K.group, value, "day"),
  };
}
