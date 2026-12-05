"use client";

import { hasDataTriggerPanel } from "./data-trigger-fields";
import { SchemaFields } from "./schema-fields";
import type { StepPanelModel } from "@/automation/types/builder";

export interface SchemaSectionProps {
  model: StepPanelModel;
}

/**
 * Off-chain triggers with no panel of their own (custom events and the like):
 * the fields the backend's schema lists, as plain fields.
 */
export function SchemaSection({ model }: SchemaSectionProps) {
  const { step, catalogs, nodeId } = model;
  const { selection, schemaQuery, schemaFields, schemaEssentialFields } = step;
  const { schemaType } = selection;

  const show =
    !selection.triggerIsOnchain &&
    !selection.isDefiHealthTrigger &&
    !selection.triggerResource &&
    !hasDataTriggerPanel(schemaType) &&
    schemaType !== "split" &&
    !selection.hasDedicatedPanel &&
    (schemaQuery.isFetching ||
      schemaFields.length > 0 ||
      schemaQuery.error instanceof Error);
  if (!show) return null;

  return (
    <SchemaFields
      key={nodeId}
      fields={schemaEssentialFields}
      values={selection.data}
      loading={schemaQuery.isFetching}
      error={
        schemaQuery.error instanceof Error ? schemaQuery.error.message : null
      }
      eventSuggestions={
        selection.isTrigger ? (catalogs.appEventNames ?? []) : []
      }
      onValue={step.updateSchemaFieldValue}
    />
  );
}
