import type { ConditionNode } from "@/automation/contracts";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";

/** A new, blank exit rule: a field rule when contact fields exist, else an event rule. */
export function freshExitRule(catalog: ConditionCatalog): ConditionNode {
  return catalog.fields !== null && catalog.fields.length > 0
    ? { kind: "field", key: "", op: "eq" }
    : { kind: "event", event: "", op: "happened", since: "entry" };
}

/**
 * Keep one stable key per rule, so removing a rule does not hand its editor
 * (and the half-typed rows in it) to the rule below. Returns the same array
 * when the count already matches; otherwise keeps existing keys by position
 * and makes new ones for the extras.
 */
export function reconcileRuleKeys(
  keys: readonly string[],
  count: number,
  makeKey: () => string
): readonly string[] {
  if (keys.length === count) return keys;
  return Array.from({ length: count }, (_, i) => keys[i] ?? makeKey());
}
