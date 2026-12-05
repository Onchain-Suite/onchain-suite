"use client";

import { Cancel01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

import { ConditionIssueList } from "./condition-issue-list";
import { EventLeafFields } from "./event-leaf-fields";
import { FieldLeafFields } from "./field-leaf-fields";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import {
  emptyEventLeaf,
  emptyFieldLeaf,
  type LeafDraft,
  type LeafKind,
} from "@/automation/utils/conditions/condition-draft";
import type { ConditionIssue } from "@/automation/utils/conditions/condition-issues";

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

export interface ConditionLeafRowProps {
  leaf: LeafDraft;
  onChange: (next: LeafDraft) => void;
  onRemove: () => void;
  issues: readonly ConditionIssue[] | undefined;
  options: LeafRowOptions;
}

/** One rule: what kind it is, its fields, its issues, and a remove button. */
export function ConditionLeafRow({
  leaf,
  onChange,
  onRemove,
  issues,
  options,
}: ConditionLeafRowProps) {
  const { catalog, kinds } = options;
  const showKinds = kinds.length > 1;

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
    <li className="cde-row">
      <div className="abp-rowbody">
        {showKinds ? (
          <div className="abp-seg" role="radiogroup" aria-label="Rule type">
            {kinds.map((kind) => (
              <button
                key={kind}
                type="button"
                role="radio"
                aria-checked={leaf.kind === kind}
                onClick={() => switchKind(kind)}
              >
                {KIND_LABELS[kind]}
              </button>
            ))}
          </div>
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
      <button
        type="button"
        className="abp-x"
        aria-label="Remove rule"
        onClick={onRemove}
      >
        <Icon icon={Cancel01Icon} className="size-3.5" />
      </button>
    </li>
  );
}
