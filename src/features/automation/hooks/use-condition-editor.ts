"use client";

import { useCallback, useMemo, useState } from "react";

import type { LeafRowOptions } from "@/automation/components/conditions/condition-leaf-row";
import type { ConditionNode } from "@/automation/contracts";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import {
  type ConditionDraft,
  conditionToDraft,
  countDraftLeaves,
  draftToCondition,
  type FieldTypeOf,
  type GroupMode,
  type LeafKind,
  MAX_CONDITION_LEAVES,
  type RowDraft,
} from "@/automation/utils/conditions/condition-draft";
import {
  appendGroup,
  newLeaf,
  removeRowById,
  replaceRowById,
} from "@/automation/utils/conditions/condition-editing";
import {
  assignIssuesToRows,
  type ConditionIssue,
} from "@/automation/utils/conditions/condition-issues";
import type { ConditionEventSince } from "@/automation/utils/conditions/event-leaf";

export interface UseConditionEditorParams {
  value: ConditionNode | null;
  onChange: (next: ConditionNode | null) => void;
  catalog: ConditionCatalog;
  issues?: readonly ConditionIssue[];
  kinds: readonly LeafKind[];
  eventSince: ConditionEventSince;
  allowNotHappened: boolean;
}

interface DraftState {
  draft: ConditionDraft;
  /** The wire condition the draft stands for, as JSON. */
  key: string;
}

/**
 * The condition editor's draft and what it can do. The draft keeps the row ids
 * and half-typed values; the parent stores only the wire condition, which this
 * emits on every edit.
 */
export function useConditionEditor({
  value,
  onChange,
  catalog,
  issues,
  kinds,
  eventSince,
  allowNotHappened,
}: UseConditionEditorParams) {
  const typeOf = useMemo<FieldTypeOf>(() => {
    const types = new Map((catalog.fields ?? []).map((f) => [f.key, f.type]));
    return (key) => types.get(key);
  }, [catalog.fields]);

  // Rebuild the draft only when the value changes from OUTSIDE (a load, a
  // rule removed above this one); our own edits come back equal to what we
  // emitted and must not reset the rows the user is typing in.
  const valueKey = JSON.stringify(value ?? null);
  const [state, setState] = useState<DraftState>(() => ({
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

  const setRows = (rows: RowDraft[]) => commit({ ...draft, rows });

  return {
    draft,
    rowOptions,
    byRow,
    unassigned,
    full: countDraftLeaves(draft) >= MAX_CONDITION_LEAVES,
    setMode: (mode: GroupMode) => commit({ ...draft, mode }),
    replaceRow: (id: string, row: RowDraft) =>
      setRows(replaceRowById(draft.rows, id, row)),
    removeRow: (id: string) => setRows(removeRowById(draft.rows, id)),
    addRule: () => setRows([...draft.rows, newLeaf(offered, eventSince)]),
    addGroup: () => commit(appendGroup(draft, newLeaf(offered, eventSince))),
  };
}
