import { isJsonObject } from "@/lib/utils";

import type { ConditionNode, FieldOp } from "@/automation/contracts";
import type {
  BranchPath,
  ConditionPath,
  LegacyPath,
} from "@/automation/utils/data-steps/branch-rules-types";

export const text = (v: unknown): string =>
  typeof v === "string" ? v.trim() : "";

let sequence = 0;
const nextPathId = (): string => {
  sequence += 1;
  return `path-${Date.now().toString(36)}-${sequence}`;
};

export const ruleTarget = (r: Record<string, unknown>): string =>
  text(r.target) || text(r.targetNodeId) || text(r.to) || text(r.nodeId);

/** A rule with an object `condition` is a contact-condition rule; a legacy
 *  rule may carry `condition` too, but as a string naming its field. */
export const isConditionRule = (r: Record<string, unknown>): boolean =>
  "condition" in r && (r.condition === null || isJsonObject(r.condition));

/** The rule list a branch carries: `branches` (builder) else `rules`. */
export const rawRules = (
  data: Record<string, unknown>
): Record<string, unknown>[] => {
  const list = Array.isArray(data.branches)
    ? data.branches
    : Array.isArray(data.rules)
      ? data.rules
      : [];
  return list.map((r) => (isJsonObject(r) ? r : {}));
};

/** A branch's paths, in the order they are checked. */
export const readBranchPaths = (data: Record<string, unknown>): BranchPath[] =>
  rawRules(data).map((r, i): BranchPath => {
    const id = text(r.id) || text(r.ruleId) || `rule-${i}`;
    if (isConditionRule(r)) {
      return {
        id,
        kind: "condition",
        label: text(r.label),
        condition: isJsonObject(r.condition)
          ? (r.condition as unknown as ConditionNode)
          : null,
        target: ruleTarget(r),
      };
    }
    return {
      id,
      kind: "legacy",
      field: text(r.field ?? r.key ?? r.attribute ?? r.path ?? r.condition),
      operator: text(r.operator ?? r.op ?? r.comparator) || "eq",
      value: r.value,
      target: ruleTarget(r),
    };
  });

export const hasConditionPaths = (data: Record<string, unknown>): boolean =>
  rawRules(data).some(isConditionRule);

/** A new path: one empty rule of the kind the workspace can use. */
export const newConditionPath = (withFields: boolean): ConditionPath => ({
  id: nextPathId(),
  kind: "condition",
  label: "",
  condition: withFields
    ? { kind: "field", key: "", op: "eq" }
    : { kind: "event", event: "", op: "happened", since: "entry" },
  target: "",
});

const wirePath = (p: BranchPath): Record<string, unknown> => {
  if (p.kind === "legacy") {
    return {
      id: p.id,
      field: p.field,
      operator: p.operator,
      value: p.value,
      target: p.target,
    };
  }
  return {
    id: p.id,
    ...(p.label.trim() ? { label: p.label.trim() } : {}),
    condition: p.condition,
    target: p.target,
  };
};

/**
 * What the node stores for its paths. With any contact-condition path, only
 * `branches` is written: the backend reads `rules` AND `branches`, so a copy
 * in both would check (and validate) every path twice. A branch with only
 * legacy rules keeps writing both keys, exactly as it always has.
 */
export const writeBranchPaths = (
  paths: readonly BranchPath[]
): Record<string, unknown> => {
  const branches = paths.map(wirePath);
  return paths.some((p) => p.kind === "condition")
    ? { branches, rules: undefined }
    : { branches, rules: branches };
};

const LEGACY_OPS: Record<string, FieldOp> = {
  eq: "eq",
  neq: "neq",
  gte: "gte",
  lte: "lte",
  contains: "contains",
  exists: "exists",
};

/**
 * A legacy rule as a contact condition on the field of the same name. Not a
 * no-op: the old rule read the entry's context, the new one reads the
 * contact's stored field, which is the point of converting.
 */
export const convertLegacyPath = (p: LegacyPath): ConditionPath => {
  const op = LEGACY_OPS[p.operator.toLowerCase()] ?? "eq";
  const raw =
    p.value === undefined || p.value === null ? "" : String(p.value).trim();
  const n = Number(raw);
  const value = raw === "" ? undefined : Number.isFinite(n) ? n : raw;
  return {
    id: p.id,
    kind: "condition",
    label: "",
    condition:
      op === "exists" || value === undefined
        ? { kind: "field", key: p.field, op }
        : { kind: "field", key: p.field, op, value },
    target: p.target,
  };
};
