import { Field } from "../panel-ui";
import { PropertySelect } from "@/automation/components/flow-automation/property-select";
import type { BuilderSchemaField } from "@/automation/utils/builder-schema";
import { pickText } from "@/automation/utils/coerce";
import { schemaFieldLabel } from "@/automation/utils/schema-field";

export interface SchemaFieldControlProps {
  field: BuilderSchemaField;
  value: unknown;
  onValue: (field: BuilderSchemaField, value: unknown) => void;
}

/** A field with a fixed set of options, as a picker. */
export function SchemaSelectField({
  field,
  value,
  onValue,
}: SchemaFieldControlProps) {
  return (
    <Field label={schemaFieldLabel(field)} hint={field.description}>
      <PropertySelect
        placeholder={field.placeholder ?? `Choose ${field.label.toLowerCase()}`}
        value={pickText(value)}
        options={field.options.map((o) => ({
          value: o.value,
          label: o.label,
        }))}
        onChange={(next) => onValue(field, next)}
      />
    </Field>
  );
}
