"use client";

import { useState } from "react";

import type { BuilderSchemaField } from "@/automation/utils/builder-schema";
import {
  isInvalidJson,
  jsonFieldText,
  parseJsonInput,
} from "@/automation/utils/schema-field";

export interface JsonFieldDraft {
  text: string;
  invalid: boolean;
  onType: (next: string) => void;
}

/**
 * JSON is kept as typed until it parses, so a half-written object is not
 * lost; every parseable edit is applied to the step straight away.
 */
export function useJsonFieldDraft(
  field: BuilderSchemaField,
  value: unknown,
  onValue: (field: BuilderSchemaField, value: unknown) => void
): JsonFieldDraft {
  const [draft, setDraft] = useState<string | null>(null);
  const text = jsonFieldText(draft, value);
  return {
    text,
    invalid: isInvalidJson(text),
    onType: (next) => {
      setDraft(next);
      const parsed = parseJsonInput(next, field.type);
      if (parsed.apply) onValue(field, parsed.value);
    },
  };
}
