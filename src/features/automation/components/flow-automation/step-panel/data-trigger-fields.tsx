"use client";

import { CustomEventTriggerFields } from "@/automation/components/flow-automation/step-panel/custom-event-trigger-fields";
import { FieldChangedPanel } from "@/automation/components/flow-automation/step-panel/field-changed-panel";
import type { BuilderIssue } from "@/automation/utils/builder-issues";

export { hasDataTriggerPanel } from "@/automation/utils/data-trigger";

export interface DataTriggerFieldsProps {
  type: string;
  data: Record<string, unknown>;
  /** This trigger's issues. */
  issues: readonly BuilderIssue[];
  onChange: (patch: Record<string, unknown>) => void;
}

/**
 * The settings of a trigger that reads the contact's data: "Contact field
 * changes" and "Custom event". One entry point, so the builder needs one line
 * per trigger rather than one block each.
 */
export function DataTriggerFields({
  type,
  data,
  issues,
  onChange,
}: DataTriggerFieldsProps) {
  if (type === "field_changed") {
    return (
      <FieldChangedPanel data={data} issues={issues} onChange={onChange} />
    );
  }
  if (type === "custom_event") {
    return (
      <CustomEventTriggerFields
        data={data}
        issues={issues}
        onChange={onChange}
      />
    );
  }
  return null;
}
