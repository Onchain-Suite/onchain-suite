import { useId } from "react";

import { Field } from "../panel-ui";
import type { SchemaFieldControlProps } from "./schema-select-field";
import { AutoGrowTextarea } from "@/automation/components/flow-automation/auto-grow-textarea";
import {
  coerceSchemaInput,
  schemaFieldKind,
  schemaFieldLabel,
  schemaInputType,
  schemaInputValue,
} from "@/automation/utils/schema-field";

export interface SchemaInputFieldProps extends SchemaFieldControlProps {
  suggestions: string[];
}

/** A plain text, number, date or multiline field, with optional suggestions. */
export function SchemaInputField({
  field,
  value,
  suggestions,
  onValue,
}: SchemaInputFieldProps) {
  const id = useId();
  const listId = suggestions.length > 0 ? `${id}-s` : undefined;
  return (
    <Field label={schemaFieldLabel(field)} hint={field.description}>
      {schemaFieldKind(field) === "multiline" ? (
        <AutoGrowTextarea
          className="abp-input"
          placeholder={field.placeholder}
          value={String(value ?? "")}
          onChange={(e) => onValue(field, e.target.value)}
        />
      ) : (
        <>
          <input
            type={schemaInputType(field)}
            className="abp-input"
            placeholder={field.placeholder}
            list={listId}
            value={schemaInputValue(value)}
            onChange={(e) =>
              onValue(field, coerceSchemaInput(field, e.target.value))
            }
          />
          {listId && (
            <datalist id={listId}>
              {suggestions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          )}
        </>
      )}
    </Field>
  );
}
