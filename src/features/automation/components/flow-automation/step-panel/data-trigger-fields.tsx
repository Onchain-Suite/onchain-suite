"use client";

import { useQuery } from "@tanstack/react-query";

import { PROPERTY_HINT_CLASS } from "../property-select";
import { CustomEventTriggerFields } from "./custom-event-trigger-fields";
import { FieldChangedTriggerFields } from "./field-changed-trigger-fields";
import { contactFieldsService } from "@/features/automation/contact-fields.service";
import type { BuilderIssue } from "@/features/automation/utils/builder-issues";
import { DATA_TRIGGER_TYPES } from "@/features/automation/utils/data-steps/field-trigger";

function FieldChangedPanel(props: {
  data: Record<string, unknown>;
  issues: readonly BuilderIssue[];
  onChange: (patch: Record<string, unknown>) => void;
}) {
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
    return <p className={PROPERTY_HINT_CLASS}>Loading contact fields…</p>;
  }
  return <FieldChangedTriggerFields {...props} fields={query.data ?? null} />;
}

/**
 * The settings of a trigger that reads the contact's data: "Contact field
 * changes" and "Custom event". One entry point, so the builder needs one line
 * for both rather than one block each.
 */
export function DataTriggerFields({
  type,
  data,
  issues,
  onChange,
}: {
  type: string;
  data: Record<string, unknown>;
  /** This trigger's issues. */
  issues: readonly BuilderIssue[];
  onChange: (patch: Record<string, unknown>) => void;
}) {
  if (!DATA_TRIGGER_TYPES.has(type)) return null;
  if (type === "field_changed") {
    return (
      <FieldChangedPanel data={data} issues={issues} onChange={onChange} />
    );
  }
  return (
    <CustomEventTriggerFields data={data} issues={issues} onChange={onChange} />
  );
}
