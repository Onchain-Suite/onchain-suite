"use client";

import { ArrowDown01Icon, RefreshIcon } from "@hugeicons/core-free-icons";
import { memo, useState } from "react";

import { hugeicon } from "@/components/common";

import { cn } from "@/lib/utils";

import {
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
} from "./builder-issue-icons";
import { BuilderIssueRow } from "./builder-issue-row";
import type { BuilderIssue } from "@/automation/utils/builder-issues";
import { issuesHeadline } from "@/automation/utils/issues-headline";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const ChevronDownIcon = hugeicon(ArrowDown01Icon, "ChevronDownIcon");

interface BuilderIssuesPanelProps {
  issues: BuilderIssue[];
  /** Human name of the step an issue points at, for issues that carry a nodeId. */
  labelForNode: (nodeId: string) => string;
  /** Select + centre the step on the canvas so the fix is one click away. */
  onFocusNode: (nodeId: string) => void;
  /** Re-run the backend validation pass. */
  onRecheck: () => void;
  checking?: boolean;
  /** The graph changed since the backend last checked it. */
  stale?: boolean;
}

/**
 * The builder's "what's wrong and where" list. It exists because the backend
 * rejects a graph with a single opaque line ("Automation builder graph is
 * invalid"); every issue here names the offending step and jumps to it.
 */
export const BuilderIssuesPanel = memo(function BuilderIssuesPanel({
  issues,
  labelForNode,
  onFocusNode,
  onRecheck,
  checking = false,
  stale = false,
}: BuilderIssuesPanelProps) {
  const [open, setOpen] = useState(true);

  const errors = issues.filter((issue) => issue.severity === "error");
  const warnings = issues.filter((issue) => issue.severity === "warning");

  // Rendered only when there is something to say - a panel announcing
  // "0 issues" is noise, and the header badge already carries the clean state.
  if (issues.length === 0) return null;

  return (
    <section
      aria-label="Automation issues"
      className={cn(
        "rounded-xl border bg-card",
        errors.length > 0 ? "border-error/30" : "border-warning/30"
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          {errors.length > 0 ? (
            <ExclamationCircleIcon
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-error"
            />
          ) : (
            <ExclamationTriangleIcon
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-warning"
            />
          )}
          <span className="min-w-0 truncate text-sm font-medium text-foreground">
            {issuesHeadline(errors.length, warnings.length)}
          </span>
          {stale ? (
            <span className="shrink-0 rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Graph changed
            </span>
          ) : null}
          <ChevronDownIcon
            aria-hidden="true"
            className={cn(
              "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
              open ? "" : "-rotate-90"
            )}
          />
        </button>

        <button
          type="button"
          onClick={onRecheck}
          disabled={checking}
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-60"
        >
          <ArrowPathIcon
            aria-hidden="true"
            className={cn("h-3.5 w-3.5", checking ? "animate-spin" : "")}
          />
          {checking ? "Checking…" : "Re-check"}
        </button>
      </div>

      {open ? (
        <ul className="space-y-1.5 border-t border-border px-3 py-3">
          {issues.map((issue) => (
            <li key={issue.id}>
              <BuilderIssueRow
                issue={issue}
                stepName={issue.nodeId ? labelForNode(issue.nodeId) : ""}
                onFocusNode={onFocusNode}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
});
