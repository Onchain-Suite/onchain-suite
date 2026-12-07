"use client";

import { memo } from "react";

import { cn } from "@/lib/utils";

import {
  ArrowRightIcon,
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
} from "./builder-issue-icons";
import { SEVERITY_STYLES } from "@/automation/constants/builder-issues-panel";
import type { BuilderIssue } from "@/automation/utils/builder-issues";
import { isPublicIssueCode } from "@/automation/utils/issues-headline";

interface BuilderIssueRowProps {
  issue: BuilderIssue;
  /** Human name of the step the issue points at; empty means the whole flow. */
  stepName: string;
  onFocusNode: (nodeId: string) => void;
}

/** One issue: its step, code, message and hint; a button when it has a step to jump to. */
export const BuilderIssueRow = memo(function BuilderIssueRow({
  issue,
  stepName,
  onFocusNode,
}: BuilderIssueRowProps) {
  const styles = SEVERITY_STYLES[issue.severity];
  const Icon =
    issue.severity === "error"
      ? ExclamationCircleIcon
      : ExclamationTriangleIcon;
  const body = (
    <>
      <Icon
        aria-hidden="true"
        className={cn("mt-0.5 h-4 w-4 shrink-0", styles.icon)}
      />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {stepName || "Whole flow"}
          </span>
          {isPublicIssueCode(issue.code) ? (
            <span className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              {issue.code}
            </span>
          ) : null}
        </span>
        <span className="mt-0.5 block text-sm text-foreground">
          {issue.message}
        </span>
        {issue.hint ? (
          <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
            {issue.hint}
          </span>
        ) : null}
      </span>
      {issue.nodeId ? (
        <span className="flex shrink-0 self-center items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-link">
          Fix
          <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      ) : null}
    </>
  );

  if (issue.nodeId) {
    const { nodeId } = issue;
    return (
      <button
        type="button"
        onClick={() => onFocusNode(nodeId)}
        className={cn(
          "flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors",
          styles.row
        )}
      >
        {body}
      </button>
    );
  }
  return (
    <div
      className={cn(
        "flex w-full items-start gap-2.5 rounded-lg border px-3 py-2",
        styles.row
      )}
    >
      {body}
    </div>
  );
});
