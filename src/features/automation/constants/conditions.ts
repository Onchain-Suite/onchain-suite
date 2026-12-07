import type { PropertySelectOption } from "@/automation/components/flow-automation/property-select";
import type { LeafKind } from "@/automation/utils/conditions/condition-draft";

export const EVENT_OP_OPTIONS: PropertySelectOption[] = [
  { value: "happened", label: "happened" },
  { value: "not_happened", label: "did not happen" },
];

export const EVENT_SINCE_OPTIONS: PropertySelectOption[] = [
  { value: "entry", label: "since they entered" },
  { value: "days", label: "in the last…" },
];

export const MATCH_MODE_OPTIONS = [
  { v: "all", label: "All of these" },
  { v: "any", label: "Any of these" },
] as const;

/** Rule kinds a condition editor offers unless told otherwise. */
export const ALL_RULE_KINDS: readonly LeafKind[] = ["event", "field"];
