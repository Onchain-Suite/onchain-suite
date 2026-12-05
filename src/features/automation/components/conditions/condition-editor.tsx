"use client";

import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { useCallback, useMemo, useState } from "react";

import { Icon } from "@/components/common";

import "../flow-automation/step-panel/step-panel.css";
import "./condition-editor.css";
import { ConditionIssueList } from "./condition-issue-list";
import { ConditionLeafRow, type LeafRowOptions } from "./condition-leaf-row";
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
   * "in the last N days" and never offers "since entry" (segments, which
   * have no entry). Default `any`: the user picks.
   */
  eventSince?: "entry" | "any" | "days";
  /** Offer "did not happen" on event rules. Default true. */
  allowNotHappened?: boolean;
  /** Accessible name for the rule list, e.g. "Goal condition". */
  label: string;
}

const MODE_OPTIONS: { v: GroupMode; label: string }[] = [
  { v: "all", label: "All of these" },
  { v: "any", label: "Any of these" },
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
 * what the backend reads. Reused by the goal, the exit rules and (next) branch
 * conditions and segment rules.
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
    <div className="cde" role="group" aria-label={label}>
      {draft.rows.length > 1 ? (
        <div className="abp-seg" role="radiogroup" aria-label="Match">
          {MODE_OPTIONS.map((o) => (
            <button
              key={o.v}
              type="button"
              role="radio"
              aria-checked={draft.mode === o.v}
              onClick={() => commit({ ...draft, mode: o.v })}
            >
              {o.label}
            </button>
          ))}
        </div>
      ) : null}

      <ul className="abp-rows">
        {draft.rows.map((row) =>
          row.kind === "group" ? (
            <li key={row.id} className="cde-group">
              <div className="cde-group__head">
                <div
                  className="abp-seg"
                  role="radiogroup"
                  aria-label="Group match"
                >
                  {MODE_OPTIONS.map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      role="radio"
                      aria-checked={row.mode === o.v}
                      onClick={() => replaceRow(row.id, { ...row, mode: o.v })}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="abp-x"
                  aria-label="Remove group"
                  onClick={() => removeRow(row.id)}
                >
                  <Icon icon={Cancel01Icon} className="size-3.5" />
                </button>
              </div>
              <ul className="abp-rows">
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
                  className="abp-link"
                  onClick={() =>
                    replaceRow(row.id, {
                      ...row,
                      children: [...row.children, newLeaf()],
                    })
                  }
                >
                  Add a rule to this group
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
        <div className="cde-add">
          <button
            type="button"
            className="abp-link"
            onClick={() => setRows([...draft.rows, newLeaf()])}
          >
            Add a rule
          </button>
          {allowGroups && draft.rows.length > 0 ? (
            <button
              type="button"
              className="abp-link"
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
