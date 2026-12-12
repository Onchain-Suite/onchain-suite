"use client";

import { Cancel01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

import { ConditionIssueList } from "./condition-issue-list";
import { ConditionLeafRow, type LeafRowOptions } from "./condition-leaf-row";
import { ConditionModeToggle } from "./condition-mode-toggle";
import type { SubgroupDraft } from "@/automation/utils/conditions/condition-draft";
import {
  addChild,
  newLeaf,
  removeChild,
  replaceChild,
} from "@/automation/utils/conditions/condition-editing";
import type { ConditionIssue } from "@/automation/utils/conditions/condition-issues";

export interface ConditionGroupRowProps {
  group: SubgroupDraft;
  onChange: (next: SubgroupDraft) => void;
  onRemove: () => void;
  options: LeafRowOptions;
  issuesByRow: ReadonlyMap<string, readonly ConditionIssue[]>;
  /** The condition is at its rule limit: no more can be added. */
  full: boolean;
}

/** A sub-group of rules, matched all or any, with its own add and remove. */
export function ConditionGroupRow({
  group,
  onChange,
  onRemove,
  options,
  issuesByRow,
  full,
}: ConditionGroupRowProps) {
  return (
    <li className="cde-group">
      <div className="cde-group__head">
        <ConditionModeToggle
          label="Group match"
          value={group.mode}
          onChange={(mode) => onChange({ ...group, mode })}
        />
        <button
          type="button"
          className="abp-x"
          aria-label="Remove group"
          onClick={onRemove}
        >
          <Icon icon={Cancel01Icon} className="size-3.5" />
        </button>
      </div>
      <ul className="abp-rows">
        {group.children.map((leaf) => (
          <ConditionLeafRow
            key={leaf.id}
            leaf={leaf}
            options={options}
            issues={issuesByRow.get(leaf.id)}
            onChange={(next) => onChange(replaceChild(group, leaf.id, next))}
            onRemove={() => onChange(removeChild(group, leaf.id))}
          />
        ))}
      </ul>
      <ConditionIssueList issues={issuesByRow.get(group.id)} />
      {!full ? (
        <button
          type="button"
          className="abp-link"
          onClick={() =>
            onChange(
              addChild(group, newLeaf(options.kinds, options.eventSince))
            )
          }
        >
          Add a rule to this group
        </button>
      ) : null}
    </li>
  );
}
