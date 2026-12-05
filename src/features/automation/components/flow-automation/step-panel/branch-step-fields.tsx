"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { ConditionIssueList } from "@/features/automation/components/conditions/condition-issue-list";
import type { PropertySelectOption } from "@/features/automation/components/flow-automation/property-select";
import {
  ConditionPathRow,
  LegacyPathRow,
} from "@/features/automation/components/flow-automation/step-panel/branch-path-row";
import { Field } from "@/features/automation/components/flow-automation/step-panel/panel-ui";
import { PickField } from "@/features/automation/components/flow-automation/step-panel/pick-field";
import type { ConditionCatalog } from "@/features/automation/types/condition-catalog";
import {
  type BranchIssues,
  type BranchPath,
  convertLegacyPath,
} from "@/features/automation/utils/data-steps/branch-rules";
import { hugeicon } from "@/shared/components/common/hugeicon";

const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

/**
 * If / else: paths checked top to bottom, each one a condition on the
 * contact's fields or events. A contact takes the first path they match;
 * anyone who matches none takes "Everyone else". On the canvas, a path that
 * follows Yes goes left and everyone else goes right.
 */
export function BranchStepFields({
  paths,
  steps,
  fallback,
  catalog,
  issues,
  onChange,
  onAdd,
  onFallback,
}: {
  paths: BranchPath[];
  /** The flow's other steps, as places a path can jump to. */
  steps: PropertySelectOption[];
  fallback: string;
  catalog: ConditionCatalog;
  issues: BranchIssues;
  onChange: (next: BranchPath[]) => void;
  onAdd: () => void;
  onFallback: (target: string) => void;
}) {
  const pathTargets: PropertySelectOption[] = [
    { value: "", label: "The Yes path", hint: "The left path on the canvas" },
    ...steps,
  ];
  // "" only means the No path once a path is a contact condition: those are
  // resolved at save. A branch of old rules keeps the runtime's own fallback.
  const conditional = paths.some((p) => p.kind === "condition");
  const fallbackTargets: PropertySelectOption[] = [
    conditional
      ? {
          value: "",
          label: "The No path",
          hint: "The right path on the canvas",
        }
      : {
          value: "",
          label: "Not set",
          hint: "They take the first path drawn",
        },
    ...steps,
  ];
  const stepLabel = (target: string) =>
    target === ""
      ? "the Yes path"
      : (steps.find((s) => s.value === target)?.label ?? target);

  const replace = (i: number, next: BranchPath) =>
    onChange(paths.map((p, j) => (j === i ? next : p)));
  const remove = (i: number) => onChange(paths.filter((_, j) => j !== i));

  return (
    <>
      <ConditionIssueList issues={issues.node} />
      <Field
        label="Paths"
        hint="Checked top to bottom. A contact takes the first path they match."
      >
        {paths.length === 0 ? (
          <p className="abp-note">
            No paths yet. Add one to decide who goes down the Yes path.
          </p>
        ) : (
          <ol className="abp-rows">
            {paths.map((path, i) =>
              path.kind === "condition" ? (
                <ConditionPathRow
                  key={path.id}
                  index={i}
                  path={path}
                  catalog={catalog}
                  targets={pathTargets}
                  issues={issues.byPath[i]}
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
          className="abp-link inline-flex items-center gap-1"
          onClick={onAdd}
        >
          <PlusIcon aria-hidden="true" className="h-3.5 w-3.5" />
          Add a path
        </button>
      </Field>
      <PickField
        label="Everyone else"
        value={fallback}
        options={fallbackTargets}
        onChange={onFallback}
        hint="Where a contact goes when they match none of the paths above."
      />
    </>
  );
}
