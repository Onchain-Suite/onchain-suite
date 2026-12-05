import { memo } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { LabeledField } from "./labeled-field";
import { ReachRow } from "./reach-row";
import { SegmentedControl } from "./segmented-control";
import { SettingsSection } from "./settings-section";
import {
  FORM_STYLES,
  type FormCaptureType,
  type FormStyleId,
  type FormSurface,
} from "@/forms/forms.catalog";
import type { CaptureFieldSpec, FormMeta } from "@/forms/forms.service";
import { applyStyle, applySurface } from "@/forms/utils/form-builder-meta";

const SURFACE_OPTIONS: [string, string][] = [
  ["widget", "Embed widget"],
  ["hosted", "Hosted page"],
];

const WIDGET_STYLES = FORM_STYLES.filter((s) => s.surface === "widget");

interface SettingsTypeSectionProps {
  meta: FormMeta;
  fields: CaptureFieldSpec[];
  onMeta: (updater: (m: FormMeta) => FormMeta) => void;
}

export const SettingsTypeSection = memo(function SettingsTypeSection({
  meta,
  fields,
  onMeta,
}: SettingsTypeSectionProps) {
  const emailReachable = fields.some((f) => (f.type ?? "text") === "email");
  const pushReachable = fields.some((f) => (f.type ?? "text") === "wallet");
  return (
    <SettingsSection>
      <LabeledField label="Form type">
        <Select
          value={meta.type}
          onValueChange={(v) =>
            onMeta((m) => ({ ...m, type: v as FormCaptureType }))
          }
        >
          <SelectTrigger className="h-9 w-full min-w-0" aria-label="Form type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="identity">
              Identity capture - wallet + verified link
            </SelectItem>
            <SelectItem value="lead">
              Lead capture - email, wallet optional
            </SelectItem>
          </SelectContent>
        </Select>
      </LabeledField>
      <SegmentedControl
        label="Surface"
        value={meta.surface}
        options={SURFACE_OPTIONS}
        onChange={(v) => onMeta((m) => applySurface(m, v as FormSurface))}
      />
      {meta.surface === "widget" ? (
        <LabeledField label="Widget style">
          <Select
            value={meta.style}
            onValueChange={(v) =>
              onMeta((m) => applyStyle(m, v as FormStyleId))
            }
          >
            <SelectTrigger
              className="h-9 w-full min-w-0"
              aria-label="Widget style"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WIDGET_STYLES.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LabeledField>
      ) : null}
      <div className="space-y-1 rounded-md bg-muted/40 p-2.5 text-xs">
        <p className="font-medium text-foreground">This form makes contacts</p>
        <ReachRow
          on={emailReachable}
          yes="Email-reachable"
          no="Email-reachable - add an Email field"
        />
        <ReachRow
          on={pushReachable}
          yes="Push-reachable"
          no="Push-reachable - add Connect wallet"
        />
      </div>
    </SettingsSection>
  );
});
