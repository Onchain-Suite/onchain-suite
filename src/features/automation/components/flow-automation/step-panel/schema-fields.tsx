"use client";

import { RefreshIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { SchemaField } from "./schema/schema-field";
import type { BuilderSchemaField } from "@/automation/utils/builder-schema";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");

export interface SchemaFieldsProps {
  fields: BuilderSchemaField[];
  values: Record<string, unknown>;
  loading: boolean;
  error: string | null;
  /** Recent event names, offered on an `event` field. */
  eventSuggestions: string[];
  onValue: (field: BuilderSchemaField, value: unknown) => void;
}

const NO_SUGGESTIONS: string[] = [];

/**
 * The settings the backend's schema lists for a step with no panel of its
 * own (custom events and other off-chain triggers). Plain fields, like
 * every other step.
 */
export function SchemaFields({
  fields,
  values,
  loading,
  error,
  eventSuggestions,
  onValue,
}: SchemaFieldsProps) {
  return (
    <>
      {loading && fields.length === 0 && (
        <p className="abp-hint inline-flex items-center gap-1.5">
          <ArrowPathIcon
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin"
          />
          Loading its settings…
        </p>
      )}
      {error && (
        <p className="abp-note abp-note--warn">
          Couldn&apos;t load its settings: {error}
        </p>
      )}
      {fields.map((f) => (
        <SchemaField
          key={f.key}
          field={f}
          value={values[f.key]}
          suggestions={f.key === "event" ? eventSuggestions : NO_SUGGESTIONS}
          onValue={onValue}
        />
      ))}
    </>
  );
}
