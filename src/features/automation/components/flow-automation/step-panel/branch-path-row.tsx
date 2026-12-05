"use client";

import { Cancel01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";

import { ConditionEditor } from "@/automation/components/conditions/condition-editor";
import { ConditionIssueList } from "@/automation/components/conditions/condition-issue-list";
import {
  PropertySelect,
  type PropertySelectOption,
} from "@/automation/components/flow-automation/property-select";
import type { ConditionCatalog } from "@/automation/types/condition-catalog";
import type {
  BranchPathIssues,
  ConditionPath,
  LegacyPath,
} from "@/automation/utils/data-steps/branch-rules";

interface RemoveButtonProps {
  index: number;
  onRemove: () => void;
}

function RemoveButton({ index, onRemove }: RemoveButtonProps) {
  return (
    <button
      type="button"
      className="abp-x"
      aria-label={`Remove path ${index + 1}`}
      onClick={onRemove}
    >
      <Icon icon={Cancel01Icon} className="size-3.5" />
    </button>
  );
}

export interface ConditionPathRowProps {
  index: number;
  path: ConditionPath;
  catalog: ConditionCatalog;
  /** "" is the Yes path; the rest are steps of this flow. */
  targets: PropertySelectOption[];
  issues: BranchPathIssues | undefined;
  onChange: (next: ConditionPath) => void;
  onRemove: () => void;
}

/** One path of an If / else: its name, who takes it, and where it goes. */
export function ConditionPathRow({
  index,
  path,
  catalog,
  targets,
  issues,
  onChange,
  onRemove,
}: ConditionPathRowProps) {
  return (
    <li>
      <span className="abp-rowtag">{index + 1}</span>
      <div className="abp-rowbody">
        <input
          className="abp-input"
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
        <div className="cde-inline">
          <span>Then go to</span>
        </div>
        <PropertySelect
          value={path.target}
          options={targets}
          onChange={(target) => onChange({ ...path, target })}
        />
        <ConditionIssueList issues={issues?.target} />
        <ConditionIssueList issues={issues?.path} />
      </div>
      <RemoveButton index={index} onRemove={onRemove} />
    </li>
  );
}

const valueText = (value: unknown): string =>
  value === undefined || value === null ? "" : String(value);

export interface LegacyPathRowProps {
  index: number;
  path: LegacyPath;
  targetLabel: string;
  onConvert: () => void;
  onRemove: () => void;
}

/**
 * A rule saved before contact conditions. It reads the entry's own data, not
 * the contact's fields, so it is shown as it is and offered as a conversion
 * rather than edited in a form that would mean something different.
 */
export function LegacyPathRow({
  index,
  path,
  targetLabel,
  onConvert,
  onRemove,
}: LegacyPathRowProps) {
  const valueless = path.operator === "exists";
  return (
    <li>
      <span className="abp-rowtag">{index + 1}</span>
      <div className="abp-rowbody">
        <p className="abp-hint">
          <b className="abp-mono">
            {path.field || "(no field)"} {path.operator}
            {valueless ? "" : ` ${valueText(path.value)}`}
          </b>
          {targetLabel ? `, then ${targetLabel}` : ""}
        </p>
        <p className="abp-hint">
          Set up before contact conditions: it checks the data the contact
          entered with, not their saved fields.
        </p>
        <button type="button" className="abp-link" onClick={onConvert}>
          Convert to a contact field condition
        </button>
      </div>
      <RemoveButton index={index} onRemove={onRemove} />
    </li>
  );
}
