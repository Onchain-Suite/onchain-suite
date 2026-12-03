"use client";

import { CONDITION_ROW_CLASS } from "./condition-classes";
import { ConditionIssueList } from "./condition-issue-list";
import { EventLeafFields } from "./event-leaf-fields";
import { FieldLeafFields } from "./field-leaf-fields";
import { RemoveRowButton } from "./remove-row-button";
import { SegmentedChoice } from "./segmented-choice";
import type { ConditionCatalog } from "@/features/automation/types/condition-catalog";
import {
  emptyEventLeaf,
  emptyFieldLeaf,
  type LeafDraft,
  type LeafKind,
} from "@/features/automation/utils/conditions/condition-draft";
import type { ConditionIssue } from "@/features/automation/utils/conditions/condition-issues";

const KIND_LABELS: Record<LeafKind, string> = {
  event: "An event",
  field: "A field",
};

export interface LeafRowOptions {
  catalog: ConditionCatalog;
  /** Kinds this editor offers; already narrowed to what the catalog supports. */
  kinds: readonly LeafKind[];
  eventSince: "entry" | "any" | "days";
  allowNotHappened: boolean;
}

/** One rule: what kind it is, its fields, its issues, and a remove button. */
export function ConditionLeafRow({
  leaf,
  onChange,
  onRemove,
  issues,
  options,
}: {
  leaf: LeafDraft;
  onChange: (next: LeafDraft) => void;
  onRemove: () => void;
  issues: readonly ConditionIssue[] | undefined;
  options: LeafRowOptions;
}) {
  const { catalog, kinds } = options;

  const switchKind = (kind: LeafKind) => {
    if (kind === leaf.kind) return;
    const fresh =
      kind === "event"
        ? {
            ...emptyEventLeaf(),
            ...(options.eventSince === "days"
              ? { since: "days" as const }
              : {}),
          }
        : emptyFieldLeaf();
    onChange({ ...fresh, id: leaf.id });
  };

  return (
    <li className={CONDITION_ROW_CLASS}>
      <div className="min-w-0 flex-1 space-y-2">
        {kinds.length > 1 ? (
          <SegmentedChoice
            label="Rule type"
            value={leaf.kind}
            options={kinds.map((k) => ({ value: k, label: KIND_LABELS[k] }))}
            onChange={switchKind}
          />
        ) : null}
        {leaf.kind === "event" ? (
          <EventLeafFields
            leaf={leaf}
            events={catalog.events}
            onChange={onChange}
            eventSince={options.eventSince}
            allowNotHappened={options.allowNotHappened}
          />
        ) : (
          <FieldLeafFields
            leaf={leaf}
            fields={catalog.fields ?? []}
            onChange={onChange}
          />
        )}
        <ConditionIssueList issues={issues} />
      </div>
      <RemoveRowButton label="Remove rule" onClick={onRemove} />
    </li>
  );
}
