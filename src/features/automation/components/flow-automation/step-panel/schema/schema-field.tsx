import { SchemaInputField } from "./schema-input-field";
import { SchemaJsonField } from "./schema-json-field";
import { SchemaSelectField } from "./schema-select-field";
import { SchemaToggleField } from "./schema-toggle-field";
import type { BuilderSchemaField } from "@/automation/utils/builder-schema";
import { schemaFieldKind } from "@/automation/utils/schema-field";

export interface SchemaFieldProps {
  field: BuilderSchemaField;
  value: unknown;
  suggestions: string[];
  onValue: (field: BuilderSchemaField, value: unknown) => void;
}

/** One field the backend's schema describes, as the right kind of control. */
export function SchemaField({
  field,
  value,
  suggestions,
  onValue,
}: SchemaFieldProps) {
  switch (schemaFieldKind(field)) {
    case "select":
      return (
        <SchemaSelectField field={field} value={value} onValue={onValue} />
      );
    case "toggle":
      return (
        <SchemaToggleField field={field} value={value} onValue={onValue} />
      );
    case "json":
      return <SchemaJsonField field={field} value={value} onValue={onValue} />;
    default:
      return (
        <SchemaInputField
          field={field}
          value={value}
          suggestions={suggestions}
          onValue={onValue}
        />
      );
  }
}
