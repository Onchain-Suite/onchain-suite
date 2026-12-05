"use client";

import { cn } from "@/lib/utils";

import type { useSegmentPreview } from "@/audience/hooks/use-segment-preview";
import {
  PREVIEW_MESSAGES,
  previewHeadline,
  previewReach,
  previewState,
} from "@/audience/utils/segment-preview-text";

export interface SegmentPreviewSummaryProps {
  preview: ReturnType<typeof useSegmentPreview>;
  hasRules: boolean;
}

/** The live count under a list's rules: who matches, and who can be reached. */
export function SegmentPreviewSummary({
  preview,
  hasRules,
}: SegmentPreviewSummaryProps) {
  const state = previewState({
    hasRules,
    complete: preview.complete,
    unsupported: preview.unsupported,
    failed: preview.failed,
    pending: preview.pending,
    issueCount: preview.issues.length,
    hasResult: preview.result !== undefined,
  });
  if (state === "hidden") return null;

  return (
    <div
      aria-live="polite"
      className="rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm"
    >
      {state === "ready" && preview.result ? (
        <div
          className={cn(
            "flex flex-wrap items-baseline gap-x-3 gap-y-1 transition-opacity",
            preview.pending && "opacity-60"
          )}
        >
          <span className="font-semibold tabular-nums text-foreground">
            {previewHeadline(preview.result)}
          </span>
          <span className="tabular-nums text-muted-foreground">
            {previewReach(preview.result)}
          </span>
        </div>
      ) : (
        <span
          className={cn(
            "text-muted-foreground",
            state === "failed" && "text-warning"
          )}
        >
          {PREVIEW_MESSAGES[state as keyof typeof PREVIEW_MESSAGES]}
        </span>
      )}
    </div>
  );
}
