import type { FieldOp } from "@/automation/contracts";
import type {
  EventLeafDraft,
  FieldLeafDraft,
  WhereDraft,
} from "@/automation/utils/conditions/condition-draft-types";

let sequence = 0;
export const nextDraftId = (): string => {
  sequence += 1;
  return `cd${sequence}`;
};

export const emptyEventLeaf = (event = ""): EventLeafDraft => ({
  id: nextDraftId(),
  kind: "event",
  event,
  op: "happened",
  since: "entry",
  sinceDays: "7",
  where: [],
});

export const emptyFieldLeaf = (
  key = "",
  op: FieldOp = "eq"
): FieldLeafDraft => ({
  id: nextDraftId(),
  kind: "field",
  key,
  op,
  value: "",
  values: [],
});

export const emptyWhere = (): WhereDraft => ({
  id: nextDraftId(),
  path: "",
  op: "eq",
  value: "",
});
