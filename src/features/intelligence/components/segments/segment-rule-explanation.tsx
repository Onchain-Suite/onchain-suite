"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { formatCount } from "@/utils/number-format";

import type { SegmentExplanation } from "@/features/intelligence/contracts/segment-rules";
import { describeRule } from "@/features/intelligence/utils/segment-builder";

const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);

/**
 * Why a segment has the members it has: per rule, how many contacts it
 * selects on its own and how many it cannot judge because the value is
 * unknown. Counts come from the backend's own compiled rules, so the parts
 * and the total cannot disagree about what a rule means.
 */
export function SegmentRuleExplanation({
  explanation,
}: {
  explanation: SegmentExplanation;
}) {
  return (
    <div className="space-y-2">
      {explanation.rulesProblem ? (
        <SegmentRulesProblem message={explanation.rulesProblem} />
      ) : null}
      {explanation.rules.length > 0 ? (
        <>
          <div className="text-xs font-medium text-muted-foreground">
            {explanation.combine === "any"
              ? "Members match any rule"
              : explanation.combine === "all"
                ? "Members match every rule"
                : "Members match this rule"}
          </div>
          <ul className="space-y-1.5">
            {explanation.rules.map((r) => (
              <li
                key={`${r.index}-${r.path}`}
                className="rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs"
              >
                <div className="font-medium text-foreground">
                  {describeRule(r.rule)}
                </div>
                <div className="mt-0.5 text-muted-foreground">
                  {formatCount(r.matched)} match on their own
                  {r.unknown !== null && r.unknown > 0
                    ? ` · ${formatCount(r.unknown)} unknown, not counted`
                    : ""}
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

/** The backend's reason a segment's rules select nobody. */
export function SegmentRulesProblem({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-bg px-3 py-2 text-xs text-warning"
    >
      <ExclamationTriangleIcon
        aria-hidden="true"
        className="mt-0.5 h-4 w-4 shrink-0"
      />
      <span>{message}</span>
    </div>
  );
}
