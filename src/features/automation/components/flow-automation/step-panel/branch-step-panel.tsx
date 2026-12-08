"use client";

import { useMemo } from "react";

import { isJsonObject } from "@/lib/utils";

import { BranchStepFields } from "./branch-step-fields";
import { useConditionCatalog } from "@/automation/hooks/use-condition-catalog";
import type { Node } from "@/automation/types/flow-graph";
import type { BuilderIssue } from "@/automation/utils/builder-issues";
import { asString, pickText } from "@/automation/utils/coerce";
import {
  branchIssuesOf,
  type BranchPath,
  newConditionPath,
  readBranchPaths,
  writeBranchPaths,
} from "@/automation/utils/data-steps/branch-rules";
import { stepKindLabel } from "@/automation/utils/step-summary";

export interface BranchStepPanelProps {
  nodeData: Record<string, unknown>;
  nodes: Node[];
  selectedNode: string;
  /** This step's issues. */
  issues: readonly BuilderIssue[];
  onChange: (patch: Record<string, unknown>) => void;
}

/**
 * The If / else step's settings: its paths, read from the node and written
 * back to it (`branch-rules.ts` owns the wire shape).
 */
export function BranchStepPanel({
  nodeData,
  nodes,
  selectedNode,
  issues,
  onChange,
}: BranchStepPanelProps) {
  const catalog = useConditionCatalog();
  const paths = useMemo(() => readBranchPaths(nodeData), [nodeData]);
  const placed = useMemo(() => branchIssuesOf(issues), [issues]);

  const fallback = pickText(
    nodeData.defaultTarget,
    nodeData.elseTarget,
    nodeData.fallbackTarget
  );

  // Steps a path can jump to (everything except this node + blanks).
  const steps = useMemo(
    () =>
      nodes
        .filter(
          (node) => node.id !== selectedNode && node.type !== "placeholder"
        )
        .map((node) => ({
          value: node.id,
          label:
            asString(isJsonObject(node.data) ? node.data.label : "") ||
            stepKindLabel(node.type) ||
            node.id,
        })),
    [nodes, selectedNode]
  );

  const write = (next: BranchPath[]) => onChange(writeBranchPaths(next));

  return (
    <BranchStepFields
      paths={paths}
      steps={steps}
      fallback={fallback}
      catalog={catalog}
      issues={placed}
      onChange={write}
      onAdd={() => write([...paths, newConditionPath(catalog.fields !== null)])}
      onFallback={(next) =>
        onChange({
          defaultTarget: next || undefined,
          elseTarget: undefined,
          fallbackTarget: undefined,
        })
      }
    />
  );
}
