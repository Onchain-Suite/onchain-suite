"use client";

import { useQuery } from "@tanstack/react-query";

import { formatCount } from "@/utils/number-format";

import {
  SegmentRuleExplanation,
  SegmentRulesProblem,
} from "./segment-rule-explanation";
import { segmentRulesService } from "@/features/intelligence/segment-rules.service";

/**
 * "Why these members": the saved segment's rules, each with how many
 * contacts it matches on its own and how many it cannot judge. Renders
 * nothing for segments without rules (wallet lists, tag lists).
 */
export function SegmentExplainPanel({ segmentId }: { segmentId: string }) {
  const query = useQuery({
    queryKey: ["intelligence", "segments", segmentId, "explain"],
    queryFn: () => segmentRulesService.explainSegment(segmentId),
    enabled: segmentId.length > 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const explain = query.data;
  if (!explain || (explain.rules.length === 0 && !explain.rulesProblem)) {
    return null;
  }

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h3 className="font-medium text-foreground">Why these members</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {formatCount(explain.total)} member{explain.total === 1 ? "" : "s"}.
        Wallets with an unknown value are never counted as above or below a
        threshold.
      </p>
      <div className="mt-4">
        {explain.rules.length > 0 ? (
          <SegmentRuleExplanation explanation={explain} />
        ) : explain.rulesProblem ? (
          <SegmentRulesProblem message={explain.rulesProblem} />
        ) : null}
      </div>
    </div>
  );
}
