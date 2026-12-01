"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import type { SegmentRules } from "../contracts/segment-rules";
import {
  SegmentRulesError,
  segmentRulesService,
} from "../segment-rules.service";
import { isRulesComplete, ruleIssuesOf } from "../utils/segment-rules";
import type { ConditionIssue } from "@/features/automation/utils/conditions/condition-issues";

/** Typing pauses this long before the count is asked for. */
export const PREVIEW_DEBOUNCE_MS = 400;

const NO_ISSUES: ConditionIssue[] = [];

/** The value, once it has stopped changing for `ms`. */
function useDebounced<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return settled;
}

/**
 * Live count for draft rules. Debounced, and keyed by the rules themselves:
 * when they change, React Query aborts the request in flight through its
 * `signal`, so a slow stale answer can never overwrite a newer one.
 *
 * `unsupported` is true after a 404 (a backend without segment rules), so the
 * caller hides the preview rather than showing an error.
 */
export function useSegmentPreview(rules: SegmentRules | null) {
  const key = JSON.stringify(rules ?? null);
  const settledKey = useDebounced(key, PREVIEW_DEBOUNCE_MS);
  const settledRules = JSON.parse(settledKey) as SegmentRules | null;

  const query = useQuery({
    queryKey: ["audience", "segment-rules", "preview", settledKey],
    queryFn: ({ signal }) =>
      segmentRulesService.preview({ rules: settledRules }, signal),
    // A row still being filled in is not worth a round trip, and its
    // "pick a field" error would land on a row the user is still typing in.
    enabled: settledRules !== null && isRulesComplete(settledRules),
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 30_000,
  });

  const info =
    query.error instanceof SegmentRulesError ? query.error.info : null;
  const issues = useMemo(() => (info ? ruleIssuesOf(info) : NO_ISSUES), [info]);
  return {
    /** True while the rules are still settling or the count is loading. */
    pending: key !== settledKey || query.isFetching,
    /** False while a rule is missing its field, event or value. */
    complete: rules !== null && isRulesComplete(rules),
    result: rules && !query.isError ? query.data : undefined,
    issues,
    unsupported: info?.status === 404,
    failed: query.isError && info?.status !== 404 && issues.length === 0,
  };
}

/**
 * Whether this backend has rule-based lists. Asks for the whole-workspace
 * count once (no criteria) and reads a 404 as "not here", so the rules
 * options stay hidden instead of failing on save. Any other failure counts
 * as supported: the real call will say what is wrong.
 */
export function useSegmentRulesSupported(enabled = true): boolean | null {
  const query = useQuery({
    queryKey: ["audience", "segment-rules", "supported"],
    queryFn: async ({ signal }) => {
      try {
        await segmentRulesService.preview({}, signal);
        return true;
      } catch (e) {
        return !(e instanceof SegmentRulesError && e.info.status === 404);
      }
    },
    enabled,
    retry: false,
    staleTime: 10 * 60_000,
  });
  return query.data ?? null;
}
