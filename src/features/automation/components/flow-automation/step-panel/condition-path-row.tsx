"use client";

import {
  PROPERTY_INPUT_CLASS,
  PropertySelect,
  type PropertySelectOption,
} from "../property-select";
import { CONDITION_INLINE_CLASS } from "@/features/automation/components/conditions/condition-classes";
import { ConditionEditor } from "@/features/automation/components/conditions/condition-editor";
import { ConditionIssueList } from "@/features/automation/components/conditions/condition-issue-list";
import { RemoveRowButton } from "@/features/automation/components/conditions/remove-row-button";
import type { ConditionCatalog } from "@/features/automation/types/condition-catalog";
import type {
  BranchPathIssues,
  ConditionPath,
} from "@/features/automation/utils/data-steps/branch-rules";

/** One path of an If / else: its name, who takes it, and where it goes. */
export function ConditionPathRow({
  index,
  path,
  catalog,
  targets,
  issues,
  onChange,
  onRemove,
}: {
  index: number;
  path: ConditionPath;
  catalog: ConditionCatalog;
  /** "" is the Yes path; the rest are steps of this flow. */
  targets: PropertySelectOption[];
  issues: BranchPathIssues | undefined;
  onChange: (next: ConditionPath) => void;
  onRemove: () => void;
}) {
  return (
    <li className="space-y-2 rounded-xl border border-border bg-background p-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          Path {index + 1}
        </span>
        <RemoveRowButton
          label={`Remove path ${index + 1}`}
          onClick={onRemove}
        />
      </div>
      <input
        className={PROPERTY_INPUT_CLASS}
        aria-label={`Name of path ${index + 1}`}
        placeholder="Name this path, e.g. VIP"
        value={path.label}
        onChange={(e) => onChange({ ...path, label: e.target.value })}
      />
      <ConditionEditor
        label={`Who takes path ${index + 1}`}
        value={path.condition}
        onChange={(condition) => onChange({ ...path, condition })}
        catalog={catalog}
        issues={issues?.condition}
      />
      <div className={CONDITION_INLINE_CLASS}>
        <span>Then go to</span>
      </div>
      <PropertySelect
        value={path.target}
        options={targets}
        onChange={(target) => onChange({ ...path, target })}
      />
      <ConditionIssueList issues={issues?.target} />
      <ConditionIssueList issues={issues?.path} />
    </li>
  );
}
