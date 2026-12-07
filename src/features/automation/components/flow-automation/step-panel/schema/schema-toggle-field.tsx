import { Toggle } from "../panel-ui";
import type { SchemaFieldControlProps } from "./schema-select-field";
import { asBoolean } from "@/automation/utils/coerce";
import { schemaFieldLabel } from "@/automation/utils/schema-field";

/** A boolean field, as a switch with its description under it. */
export function SchemaToggleField({
  field,
  value,
  onValue,
}: SchemaFieldControlProps) {
  return (
    <div className="abp-field">
      <Toggle
        label={schemaFieldLabel(field)}
        checked={asBoolean(value)}
        onChange={(v) => onValue(field, v)}
      />
      {field.description && <p className="abp-hint">{field.description}</p>}
    </div>
  );
}
