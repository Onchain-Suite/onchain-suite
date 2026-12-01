"use client";

import { useCallback, useMemo } from "react";
import type { Node } from "reactflow";

import { isJsonObject } from "@/lib/utils";

import { BranchStepFields } from "./branch-step-fields";
import {
  type BranchRule,
  normalizeBranchRule,
} from "@/features/automation/utils/builder-schema";
import { asString, pickText } from "@/features/automation/utils/coerce";

/**
 * The If / else step's settings: its rules, read from the node and written
 * back to it. Moved out of `create-automations.tsx` (CLAUDE.md 15.5) so the
 * branch panel can grow without growing that file.
 */
export function BranchStepPanel({
  nodeData,
  nodes,
  selectedNode,
  onChange,
}: {
  nodeData: Record<string, unknown>;
  nodes: Node[];
  selectedNode: string;
  onChange: (patch: Record<string, unknown>) => void;
}) {
  // Branch rules, normalized from either `branches` (builder key) or `rules`
  // (legacy/runtime key) so a node loaded from any source stays editable.
  const branchRules = useMemo<BranchRule[]>(() => {
    const raw = Array.isArray(nodeData.branches)
      ? nodeData.branches
      : Array.isArray(nodeData.rules)
        ? nodeData.rules
        : [];
    return raw.map(normalizeBranchRule);
  }, [nodeData.branches, nodeData.rules]);

  const branchDefaultTarget = pickText(
    nodeData.defaultTarget,
    nodeData.elseTarget,
    nodeData.fallbackTarget
  );

  // Nodes selectable as branch targets (everything except this node + blanks).
  const branchTargetOptions = useMemo(
    () =>
      nodes
        .filter(
          (node) => node.id !== selectedNode && node.type !== "placeholder"
        )
        .map((node) => ({
          value: node.id,
          label:
            asString(isJsonObject(node.data) ? node.data.label : "") ||
            asString(node.type) ||
            node.id,
        })),
    [nodes, selectedNode]
  );

  // Persist rules under both keys so the runtime (reads `rules`/`branches`) and
  // the builder stay in sync - mirrors the tolerant wait/`seconds` fix.
  const writeBranchRules = useCallback(
    (next: BranchRule[]) => {
      onChange({ branches: next, rules: next });
    },
    [onChange]
  );

  const addBranchRule = useCallback(() => {
    writeBranchRules([
      ...branchRules,
      {
        id: `rule-${Date.now().toString(36)}`,
        field: "",
        operator: "eq",
        value: "",
        target: "",
      },
    ]);
  }, [branchRules, writeBranchRules]);

  const updateBranchRule = useCallback(
    (id: string, patch: Partial<BranchRule>) => {
      writeBranchRules(
        branchRules.map((rule) =>
          rule.id === id ? { ...rule, ...patch } : rule
        )
      );
    },
    [branchRules, writeBranchRules]
  );

  const removeBranchRule = useCallback(
    (id: string) => {
      writeBranchRules(branchRules.filter((rule) => rule.id !== id));
    },
    [branchRules, writeBranchRules]
  );

  return (
    <BranchStepFields
      rules={branchRules}
      targets={branchTargetOptions}
      fallback={branchDefaultTarget}
      onAdd={addBranchRule}
      onUpdate={updateBranchRule}
      onRemove={removeBranchRule}
      onFallback={(next) => onChange({ defaultTarget: next })}
    />
  );
}
