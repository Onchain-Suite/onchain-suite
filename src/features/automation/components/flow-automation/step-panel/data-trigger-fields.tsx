"use client";

import { useQuery } from "@tanstack/react-query";

import { CustomEventTriggerFields } from "@/automation/components/flow-automation/step-panel/custom-event-trigger-fields";
import { FieldChangedTriggerFields } from "@/automation/components/flow-automation/step-panel/field-changed-trigger-fields";
import { contactFieldsService } from "@/automation/contact-fields.service";
import type { BuilderIssue } from "@/automation/utils/builder-issues";

/** Triggers on the contact's own data that have a panel of their own. */
const DATA_TRIGGER_TYPES = new Set(["field_changed", "custom_event"]);

export const hasDataTriggerPanel = (type: string): boolean =>
  DATA_TRIGGER_TYPES.has(type);

interface FieldChangedPanelProps {
  data: Record<string, unknown>;
  issues: readonly BuilderIssue[];
  onChange: (patch: Record<string, unknown>) => void;
}

function FieldChangedPanel(props: FieldChangedPanelProps) {
  // Same key as `useConditionCatalog`, so the goal panel and this share one
  // read. Loading is told apart from "this backend has no fields" (null).
  const query = useQuery({
    queryKey: ["automations", "builder", "contact-fields"],
    queryFn: ({ signal }) => contactFieldsService.list(signal),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 300_000,
  });
  if (query.isPending) {
    return <p className="abp-hint">Loading contact fields…</p>;
  }
  return <FieldChangedTriggerFields {...props} fields={query.data ?? null} />;
}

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
