/*
 * The condition editor's own state, and its mapping to and from the wire
 * `ConditionNode`. The public entry: the implementation is split into
 * `condition-draft-*` files (types, factories, wire to draft, draft to wire).
 */
export {
  emptyEventLeaf,
  emptyFieldLeaf,
  emptyWhere,
  nextDraftId,
} from "./condition-draft-factories";
export {
  conditionToDraft,
  leafToDraft,
  leavesOf,
  whereToDraft,
} from "./condition-draft-read";
export type {
  ConditionDraft,
  EventLeafDraft,
  FieldLeafDraft,
  FieldTypeOf,
  GroupMode,
  LeafDraft,
  LeafKind,
  RowDraft,
  SubgroupDraft,
  WhereDraft,
} from "./condition-draft-types";
export type { DraftConversion } from "./condition-draft-write";
export {
  countDraftLeaves,
  draftToCondition,
  leafToNode,
  MAX_CONDITION_LEAVES,
  whereToNode,
} from "./condition-draft-write";
