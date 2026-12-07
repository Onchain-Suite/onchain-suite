import { FieldChangedTriggerFields } from "./field-changed-trigger-fields";
import { useTriggerContactFields } from "@/automation/hooks/use-trigger-contact-fields";
import type { BuilderIssue } from "@/automation/utils/builder-issues";

export interface FieldChangedPanelProps {
  data: Record<string, unknown>;
  issues: readonly BuilderIssue[];
  onChange: (patch: Record<string, unknown>) => void;
}

/** "Contact field changes", once the org's contact fields have loaded. */
export function FieldChangedPanel(props: FieldChangedPanelProps) {
  const { pending, fields } = useTriggerContactFields();
  if (pending) {
    return <p className="abp-hint">Loading contact fields…</p>;
  }
  return <FieldChangedTriggerFields {...props} fields={fields} />;
}
