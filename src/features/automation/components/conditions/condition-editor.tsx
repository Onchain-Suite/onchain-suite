"use client";

import "../flow-automation/step-panel/step-panel.css";
import "./condition-editor.css";
import { ConditionGroupRow } from "./condition-group-row";
import { ConditionIssueList } from "./condition-issue-list";
import { ConditionLeafRow } from "./condition-leaf-row";
import { ConditionModeToggle } from "./condition-mode-toggle";
import { ALL_RULE_KINDS } from "@/automation/constants/conditions";
import type { ConditionNode } from "@/automation/contracts";
import { useConditionEditor } from "@/automation/hooks/use-condition-editor";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import {
  type LeafKind,
  MAX_CONDITION_LEAVES,
} from "@/automation/utils/conditions/condition-draft";
import type { ConditionIssue } from "@/automation/utils/conditions/condition-issues";
import type { ConditionEventSince } from "@/automation/utils/conditions/event-leaf";

export interface ConditionEditorProps {
  /** The condition in its wire shape; null when there is none yet. */
  value: ConditionNode | null;
  /** The new wire condition; null once the last rule is removed. */
  onChange: (next: ConditionNode | null) => void;
  /** Events and contact fields to pick from (`useConditionCatalog`). */
  catalog: ConditionCatalog;
  /** Issues for THIS condition, paths relative to it (`condition-issues.ts`). */
  issues?: readonly ConditionIssue[];
  /**
   * Rule kinds offered. `field` is dropped when `catalog.fields` is null.
   * Default: both.
   */
  kinds?: readonly LeafKind[];
  /** Allow `all`/`any` sub-groups (the second level). Default true. */
  allowGroups?: boolean;
  /**
   * `entry` pins event rules to "since they entered"; `days` pins them to
   * "in the last N days" and never offers "since entry" (segments, which
   * have no entry). Default `any`: the user picks.
   */
  eventSince?: ConditionEventSince;
  /** Offer "did not happen" on event rules. Default true. */
  allowNotHappened?: boolean;
  /** Accessible name for the rule list, e.g. "Goal condition". */
  label: string;
}

/**
 * Edits one contact condition: rules, optionally grouped `all`/`any` up to the
 * backend's two levels. Controlled by the wire `ConditionNode`; the row ids
 * and half-typed values live in a draft kept here, so the parent stores only
 * what the backend reads. Reused by the goal, the exit rules and (next) branch
 * conditions and segment rules.
 */
export function ConditionEditor({
  value,
  onChange,
  catalog,
  issues,
  kinds = ALL_RULE_KINDS,
  allowGroups = true,
  eventSince = "any",
  allowNotHappened = true,
  label,
}: ConditionEditorProps) {
  const editor = useConditionEditor({
    value,
    onChange,
    catalog,
    issues,
    kinds,
    eventSince,
    allowNotHappened,
  });
  const { draft, rowOptions, byRow, full } = editor;

  return (
    <div className="cde" role="group" aria-label={label}>
      {draft.rows.length > 1 ? (
        <ConditionModeToggle
          label="Match"
          value={draft.mode}
          onChange={editor.setMode}
        />
      ) : null}

      <ul className="abp-rows">
        {draft.rows.map((row) =>
          row.kind === "group" ? (
            <ConditionGroupRow
              key={row.id}
              group={row}
              options={rowOptions}
              issuesByRow={byRow}
              full={full}
              onChange={(next) => editor.replaceRow(row.id, next)}
              onRemove={() => editor.removeRow(row.id)}
            />
          ) : (
            <ConditionLeafRow
              key={row.id}
              leaf={row}
              options={rowOptions}
              issues={byRow.get(row.id)}
              onChange={(next) => editor.replaceRow(row.id, next)}
              onRemove={() => editor.removeRow(row.id)}
            />
          )
        )}
      </ul>

      <ConditionIssueList issues={editor.unassigned} />

      {!full ? (
        <div className="cde-add">
          <button type="button" className="abp-link" onClick={editor.addRule}>
            Add a rule
          </button>
          {allowGroups && draft.rows.length > 0 ? (
            <button
              type="button"
              className="abp-link"
              onClick={editor.addGroup}
            >
              Add a group
            </button>
          ) : null}
        </div>
      ) : (
        <p className="abp-hint">
          A condition holds at most {MAX_CONDITION_LEAVES} rules.
        </p>
      )}
    </div>
  );
}
