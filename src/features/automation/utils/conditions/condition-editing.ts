import {
  type ConditionDraft,
  emptyEventLeaf,
  emptyFieldLeaf,
  type LeafDraft,
  type LeafKind,
  nextDraftId,
  type RowDraft,
  type SubgroupDraft,
} from "./condition-draft";
import type { ConditionEventSince } from "./event-leaf";

/** A fresh rule of the first kind the editor offers; "days" editors start in the days window. */
export function newLeaf(
  kinds: readonly LeafKind[],
  eventSince: ConditionEventSince
): LeafDraft {
  if (kinds[0] === "field") return emptyFieldLeaf();
  return eventSince === "days"
    ? { ...emptyEventLeaf(), since: "days" }
    : emptyEventLeaf();
}

/** The draft with a new sub-group (holding `leaf`) appended; it matches the other way round from the root. */
export function appendGroup(
  draft: ConditionDraft,
  leaf: LeafDraft
): ConditionDraft {
  const group: SubgroupDraft = {
    id: nextDraftId(),
    kind: "group",
    mode: draft.mode === "all" ? "any" : "all",
    children: [leaf],
  };
  return { ...draft, rows: [...draft.rows, group] };
}

/** The rows with the one matching `id` replaced. Other rows are untouched. */
export function replaceRowById(
  rows: RowDraft[],
  id: string,
  row: RowDraft
): RowDraft[] {
  return rows.map((r) => (r.id === id ? row : r));
}

export function removeRowById(rows: RowDraft[], id: string): RowDraft[] {
  return rows.filter((r) => r.id !== id);
}

/** The sub-group with one child replaced. */
export function replaceChild(
  group: SubgroupDraft,
  id: string,
  next: LeafDraft
): SubgroupDraft {
  return {
    ...group,
    children: group.children.map((c) => (c.id === id ? next : c)),
  };
}

export function removeChild(group: SubgroupDraft, id: string): SubgroupDraft {
  return { ...group, children: group.children.filter((c) => c.id !== id) };
}

export function addChild(group: SubgroupDraft, leaf: LeafDraft): SubgroupDraft {
  return { ...group, children: [...group.children, leaf] };
}
