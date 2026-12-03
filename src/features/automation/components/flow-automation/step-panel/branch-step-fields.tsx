"use client";

import { useMemo } from "react";

import {
  PROPERTY_HINT_CLASS,
  PropertySelect,
  type PropertySelectOption,
} from "../property-select";
import { ConditionPathRow } from "./condition-path-row";
import { LegacyBranchStepFields } from "./legacy-branch-step-fields";
import { LegacyPathRow } from "./legacy-path-row";
import { PanelField } from "./panel-field";
import { ConditionIssueList } from "@/features/automation/components/conditions/condition-issue-list";
import { useConditionCatalog } from "@/features/automation/hooks/use-condition-catalog";
import type { BuilderIssue } from "@/features/automation/utils/builder-issues";
import { pickText } from "@/features/automation/utils/coerce";
import {
  branchIssuesOf,
  type BranchPath,
  convertLegacyPath,
  hasConditionPaths,
  newConditionPath,
  readBranchPaths,
  writeBranchPaths,
} from "@/features/automation/utils/data-steps/branch-rules";

/**
 * If / else: paths checked top to bottom, each one a condition on the
 * contact's fields or events. A contact takes the first path they match;
 * anyone who matches none takes "Everyone else". On the canvas, a path that
 * follows Yes leaves by the green handle and everyone else by the orange one.
 * `branch-rules.ts` owns the wire shape; this reads and writes the node.
 */
export function BranchStepFields({
  selectedNodeData,
  updateSelectedNodeData,
  branchTargetOptions,
  issues,
}: {
  selectedNodeData: Record<string, unknown>;
  updateSelectedNodeData: (patch: Record<string, unknown>) => void;
  /** Steps a path can jump to (every node but this one). */
  branchTargetOptions: PropertySelectOption[];
  /** This step's issues. */
  issues: readonly BuilderIssue[];
}) {
  const catalog = useConditionCatalog();
  // An older backend reads only flat rules: keep its editor until the
  // backend reads contact conditions, or the branch already has some.
  const legacy =
    !catalog.supportsConditions && !hasConditionPaths(selectedNodeData);
  const paths = useMemo(
    () => readBranchPaths(selectedNodeData),
    [selectedNodeData]
  );
  const placed = useMemo(() => branchIssuesOf(issues), [issues]);
  const fallback = pickText(
    selectedNodeData.defaultTarget,
    selectedNodeData.elseTarget,
    selectedNodeData.fallbackTarget
  );

  const pathTargets: PropertySelectOption[] = [
    { value: "", label: "The Yes path", hint: "The green handle" },
    ...branchTargetOptions,
  ];
  // "" only means the No path once a path is a contact condition: those are
  // resolved at save. A branch of old rules keeps the runtime's own fallback.
  const conditional = paths.some((p) => p.kind === "condition");
  const fallbackTargets: PropertySelectOption[] = [
    conditional
      ? { value: "", label: "The No path", hint: "The orange handle" }
      : { value: "", label: "Not set", hint: "They take the first path drawn" },
    ...branchTargetOptions,
  ];
  const stepLabel = (target: string) =>
    target === ""
      ? "the Yes path"
      : (branchTargetOptions.find((s) => s.value === target)?.label ?? target);

  const write = (next: BranchPath[]) =>
    updateSelectedNodeData(writeBranchPaths(next));
  const replace = (i: number, next: BranchPath) =>
    write(paths.map((p, j) => (j === i ? next : p)));
  const remove = (i: number) => write(paths.filter((_, j) => j !== i));

  if (legacy) {
    return (
      <LegacyBranchStepFields
        selectedNodeData={selectedNodeData}
        updateSelectedNodeData={updateSelectedNodeData}
        branchTargetOptions={branchTargetOptions}
      />
    );
  }

  return (
    <div className="space-y-4 rounded-[20px] border border-border bg-card p-4">
      <ConditionIssueList issues={placed.node} />
      <PanelField
        label="Paths"
        hint="Checked top to bottom. A contact takes the first path they match."
      >
        {paths.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/30 px-3 py-4 text-center text-[11px] text-muted-foreground">
            No paths yet. Add one to decide who goes down the Yes path.
          </div>
        ) : (
          <ol className="space-y-3">
            {paths.map((path, i) =>
              path.kind === "condition" ? (
                <ConditionPathRow
                  key={path.id}
                  index={i}
                  path={path}
                  catalog={catalog}
                  targets={pathTargets}
                  issues={placed.byPath[i]}
                  onChange={(next) => replace(i, next)}
                  onRemove={() => remove(i)}
                />
              ) : (
                <LegacyPathRow
                  key={path.id}
                  index={i}
                  path={path}
                  targetLabel={path.target ? stepLabel(path.target) : ""}
                  onConvert={() => replace(i, convertLegacyPath(path))}
                  onRemove={() => remove(i)}
                />
              )
            )}
          </ol>
        )}
        <button
          type="button"
          onClick={() =>
            write([...paths, newConditionPath(catalog.fields !== null)])
          }
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
        >
          + Add a path
        </button>
      </PanelField>

      <div className="space-y-1 border-t border-border pt-3">
        <PanelField label="Everyone else">
          <PropertySelect
            value={fallback}
            options={fallbackTargets}
            onChange={(next) =>
              updateSelectedNodeData({
                defaultTarget: next || undefined,
                elseTarget: undefined,
                fallbackTarget: undefined,
              })
            }
          />
        </PanelField>
        <p className={PROPERTY_HINT_CLASS}>
          Where a contact goes when they match none of the paths above.
        </p>
      </div>
    </div>
  );
}
