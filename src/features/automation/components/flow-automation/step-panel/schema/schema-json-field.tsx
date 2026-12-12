import { Field } from "../panel-ui";
import type { SchemaFieldControlProps } from "./schema-select-field";
import { useJsonFieldDraft } from "@/automation/hooks/use-json-field-draft";
import { schemaFieldLabel } from "@/automation/utils/schema-field";

/** An object, array or JSON field, edited as text that applies once it parses. */
export function SchemaJsonField({
  field,
  value,
  onValue,
}: SchemaFieldControlProps) {
  const json = useJsonFieldDraft(field, value, onValue);
  return (
    <Field label={schemaFieldLabel(field)} hint={field.description}>
      <textarea
        rows={5}
        className="abp-input abp-mono"
        placeholder={field.placeholder ?? "Valid JSON"}
        value={json.text}
        onChange={(e) => json.onType(e.target.value)}
      />
      {json.invalid && (
        <p className="abp-warn">Enter valid JSON to apply this field.</p>
      )}
    </Field>
  );
}
