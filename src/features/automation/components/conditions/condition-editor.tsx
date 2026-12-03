"use client";

import { useCallback, useMemo, useState } from "react";

import {
  CONDITION_GROUP_CLASS,
  CONDITION_LINK_CLASS,
} from "./condition-classes";
import { ConditionIssueList } from "./condition-issue-list";
import { ConditionLeafRow, type LeafRowOptions } from "./condition-leaf-row";
import { RemoveRowButton } from "./remove-row-button";
import { SegmentedChoice } from "./segmented-choice";
import { PROPERTY_HINT_CLASS } from "@/features/automation/components/flow-automation/property-select";
import type { ConditionNode } from "@/features/automation/contracts/conditions";
import type { ConditionCatalog } from "@/features/automation/types/condition-catalog";
import {
  type ConditionDraft,
  conditionToDraft,
  countDraftLeaves,
  draftToCondition,
  emptyEventLeaf,
  emptyFieldLeaf,
  type FieldTypeOf,
  type GroupMode,
  type LeafDraft,
  type LeafKind,
  MAX_CONDITION_LEAVES,
  nextDraftId,
  type RowDraft,
} from "@/features/automation/utils/conditions/condition-draft";
import {
  assignIssuesToRows,
  type ConditionIssue,
} from "@/features/automation/utils/conditions/condition-issues";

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
   * "in the last N days" and never offers "since entry". Default `any`: the
   * user picks.
   */
  eventSince?: "entry" | "any" | "days";
  /** Offer "did not happen" on event rules. Default true. */
  allowNotHappened?: boolean;
  /** Accessible name for the rule list, e.g. "Goal condition". */
  label: string;
}

const MODE_OPTIONS: { value: GroupMode; label: string }[] = [
  { value: "all", label: "All of these" },
  { value: "any", label: "Any of these" },
];

const ALL_KINDS: readonly LeafKind[] = ["event", "field"];

/** A fresh event rule that starts in the window the editor allows. */
const newEventLeaf = (
  eventSince: ConditionEditorProps["eventSince"]
): LeafDraft =>
  eventSince === "days"
    ? { ...emptyEventLeaf(), since: "days" }
    : emptyEventLeaf();

/**
 * Edits one contact condition: rules, optionally grouped `all`/`any` up to the
 * backend's two levels. Controlled by the wire `ConditionNode`; the row ids
 * and half-typed values live in a draft kept here, so the parent stores only
 * what the backend reads. Used by the goal, the exit rules and the If / else
 * paths.
 */
export function ConditionEditor({
  value,
  onChange,
  catalog,
  issues,
  kinds = ALL_KINDS,
  allowGroups = true,
  eventSince = "any",
  allowNotHappened = true,
  label,
}: ConditionEditorProps) {
  const typeOf = useMemo<FieldTypeOf>(() => {
    const types = new Map((catalog.fields ?? []).map((f) => [f.key, f.type]));
    return (key) => types.get(key);
  }, [catalog.fields]);

  // Rebuild the draft only when the value changes from OUTSIDE (a load, a
  // rule removed above this one); our own edits come back equal to what we
  // emitted and must not reset the rows the user is typing in.
  const valueKey = JSON.stringify(value ?? null);
  const [state, setState] = useState(() => ({
    draft: conditionToDraft(value),
    key: valueKey,
  }));
  let { draft } = state;
  if (state.key !== valueKey) {
    draft = conditionToDraft(value);
    setState({ draft, key: valueKey });
  }

  const commit = useCallback(
    (next: ConditionDraft) => {
      const { node } = draftToCondition(next, typeOf);
      setState({ draft: next, key: JSON.stringify(node ?? null) });
      onChange(node);
    },
    [onChange, typeOf]
  );

  const offered = useMemo(
    () => kinds.filter((k) => k !== "field" || catalog.fields !== null),
    [kinds, catalog.fields]
  );
  const rowOptions = useMemo<LeafRowOptions>(
    () => ({ catalog, kinds: offered, eventSince, allowNotHappened }),
    [catalog, offered, eventSince, allowNotHappened]
  );

  const { byRow, unassigned } = useMemo(
    () =>
      assignIssuesToRows(
        issues ?? [],
        draftToCondition(draft, typeOf).rowPaths
      ),
    [draft, issues, typeOf]
  );

  const newLeaf = (): LeafDraft =>
    offered[0] === "field" ? emptyFieldLeaf() : newEventLeaf(eventSince);
  const full = countDraftLeaves(draft) >= MAX_CONDITION_LEAVES;

  const setRows = (rows: RowDraft[]) => commit({ ...draft, rows });
  const replaceRow = (id: string, row: RowDraft) =>
    setRows(draft.rows.map((r) => (r.id === id ? row : r)));
  const removeRow = (id: string) =>
    setRows(draft.rows.filter((r) => r.id !== id));

  return (
    <div className="space-y-2" role="group" aria-label={label}>
      {draft.rows.length > 1 ? (
        <SegmentedChoice
          label="Match"
          value={draft.mode}
          options={MODE_OPTIONS}
          onChange={(mode) => commit({ ...draft, mode })}
        />
      ) : null}

      <ul className="space-y-2">
        {draft.rows.map((row) =>
          row.kind === "group" ? (
            <li key={row.id} className={CONDITION_GROUP_CLASS}>
              <div className="flex items-center gap-2">
                <SegmentedChoice
                  label="Group match"
                  className="flex-1"
                  value={row.mode}
                  options={MODE_OPTIONS}
                  onChange={(mode) => replaceRow(row.id, { ...row, mode })}
                />
                <RemoveRowButton
                  label="Remove group"
                  onClick={() => removeRow(row.id)}
                />
              </div>
              <ul className="space-y-2">
                {row.children.map((leaf) => (
                  <ConditionLeafRow
                    key={leaf.id}
                    leaf={leaf}
                    options={rowOptions}
                    issues={byRow.get(leaf.id)}
                    onChange={(next) =>
                      replaceRow(row.id, {
                        ...row,
                        children: row.children.map((c) =>
                          c.id === leaf.id ? next : c
                        ),
                      })
                    }
                    onRemove={() =>
                      replaceRow(row.id, {
                        ...row,
                        children: row.children.filter((c) => c.id !== leaf.id),
                      })
                    }
                  />
                ))}
              </ul>
              <ConditionIssueList issues={byRow.get(row.id)} />
              {!full ? (
                <button
                  type="button"
                  className={CONDITION_LINK_CLASS}
                  onClick={() =>
                    replaceRow(row.id, {
                      ...row,
                      children: [...row.children, newLeaf()],
                    })
                  }
                >
                  + Add a rule to this group
                </button>
              ) : null}
            </li>
          ) : (
            <ConditionLeafRow
              key={row.id}
              leaf={row}
              options={rowOptions}
              issues={byRow.get(row.id)}
              onChange={(next) => replaceRow(row.id, next)}
              onRemove={() => removeRow(row.id)}
            />
          )
        )}
      </ul>

      <ConditionIssueList issues={unassigned} />

      {!full ? (
        <div className="flex gap-4">
          <button
            type="button"
            className={CONDITION_LINK_CLASS}
            onClick={() => setRows([...draft.rows, newLeaf()])}
          >
            + Add a rule
          </button>
          {allowGroups && draft.rows.length > 0 ? (
            <button
              type="button"
              className={CONDITION_LINK_CLASS}
              onClick={() =>
                setRows([
                  ...draft.rows,
                  {
                    id: nextDraftId(),
                    kind: "group",
                    mode: draft.mode === "all" ? "any" : "all",
                    children: [newLeaf()],
                  },
                ])
              }
            >
              + Add a group
            </button>
          ) : null}
        </div>
      ) : (
        <p className={PROPERTY_HINT_CLASS}>
          A condition holds at most {MAX_CONDITION_LEAVES} rules.
        </p>
      )}
    </div>
  );
}
