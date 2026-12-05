import { Cancel01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import { LabeledField } from "./labeled-field";
import { FIELD_CATALOG } from "@/forms/forms.catalog";
import type { CaptureFieldSpec } from "@/forms/forms.service";

interface FieldInspectorProps {
  field: CaptureFieldSpec;
  onPatch: (key: string, patch: Partial<CaptureFieldSpec>) => void;
  onRemove: (key: string) => void;
}

export function FieldInspector({
  field,
  onPatch,
  onRemove,
}: FieldInspectorProps) {
  const type = field.type ?? "text";
  const entry = FIELD_CATALOG[type];
  const isConsent = type === "consent";
  return (
    <div className="space-y-3 rounded-lg border border-border p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {entry?.name ?? type} field
      </p>
      {type !== "wallet" ? (
        <LabeledField label={isConsent ? "Consent copy" : "Label"}>
          {isConsent ? (
            <Textarea
              rows={3}
              value={field.label ?? ""}
              onChange={(e) => onPatch(field.key, { label: e.target.value })}
            />
          ) : (
            <Input
              className="h-9"
              value={field.label ?? ""}
              onChange={(e) => onPatch(field.key, { label: e.target.value })}
            />
          )}
        </LabeledField>
      ) : (
        <p className="text-xs leading-relaxed text-muted-foreground">
          The Connect wallet button is the identity anchor - it can&apos;t be
          relabelled.
        </p>
      )}
      {entry?.canRequire ? (
        <label className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Required</span>
          <Switch
            checked={field.required ?? false}
            onCheckedChange={(v) => onPatch(field.key, { required: v })}
          />
        </label>
      ) : null}
      {!entry?.fixed ? (
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => onRemove(field.key)}
        >
          <Icon icon={Cancel01Icon} className="size-4" />
          Remove field
        </Button>
      ) : null}
    </div>
  );
}
