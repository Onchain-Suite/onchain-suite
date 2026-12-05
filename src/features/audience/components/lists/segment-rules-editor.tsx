"use client";

import { useMemo } from "react";

import { SegmentPreviewSummary } from "./segment-preview-summary";
import type { SegmentRules } from "@/audience/contracts";
import { useSegmentPreview } from "@/audience/hooks/use-segment-preview";
import { pointsNotInDiscordExample } from "@/audience/utils/segment-rules";
import type { ConditionIssue } from "@/automation";
import { useConditionCatalog } from "@/automation";
import { ConditionEditor } from "@/automation/client";

const KINDS = ["field", "event"] as const;

export interface SegmentRulesEditorProps {
  value: SegmentRules | null;
  onChange: (next: SegmentRules | null) => void;
  /** From the last create or save (`SEGMENT_RULES_INVALID`). */
  saveIssues?: readonly ConditionIssue[];
}

/**
 * The rules of a list, with the live count under them. Controlled by the wire
 * rules; issues from a failed save are passed in and merged with the ones the
 * preview finds, so either lands on its row.
 */
export function SegmentRulesEditor({
  value,
  onChange,
  saveIssues,
}: SegmentRulesEditorProps) {
  const catalog = useConditionCatalog();
  const preview = useSegmentPreview(value);
  const issues = useMemo(
    () => [...(saveIssues ?? []), ...preview.issues],
    [saveIssues, preview.issues]
  );
  const example = useMemo(
    () => pointsNotInDiscordExample(catalog.fields ?? []),
    [catalog.fields]
  );

  return (
    <div className="space-y-3">
      <ConditionEditor
        label="List rules"
        value={value}
        onChange={onChange}
        catalog={catalog}
        kinds={KINDS}
        eventSince="days"
        issues={issues}
      />
      <p className="text-xs text-muted-foreground">
        &ldquo;Is not&rdquo;, &ldquo;is none of&rdquo; and &ldquo;is
        false&rdquo; also include people who have no value for that field. Use
        &ldquo;is not set&rdquo; to pick only those.
      </p>
      {value === null && example ? (
        <button
          type="button"
          className="text-xs font-medium text-link hover:underline"
          onClick={() => onChange(example)}
        >
          Start from an example: over 500 points and not in Discord
        </button>
      ) : null}
      <SegmentPreviewSummary preview={preview} hasRules={value !== null} />
    </div>
  );
}
