import { memo } from "react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import { LabeledField } from "./labeled-field";
import { SettingsSection } from "./settings-section";
import { COMPLETION_OPTIONS } from "@/forms/forms.catalog";
import type {
  FormCompletion,
  FormDisplaySettings,
  FormMeta,
} from "@/forms/forms.service";
import type { NamedOption } from "@/forms/types/form-builder";

interface SettingsAfterSubmitSectionProps {
  meta: FormMeta;
  display: Required<FormDisplaySettings>;
  automations: NamedOption[];
  onDisplay: (d: Required<FormDisplaySettings>) => void;
  onMeta: (updater: (m: FormMeta) => FormMeta) => void;
}

export const SettingsAfterSubmitSection = memo(
  function SettingsAfterSubmitSection({
    meta,
    display,
    automations,
    onDisplay,
    onMeta,
  }: SettingsAfterSubmitSectionProps) {
    const after = meta.afterSubmit;
    const setAfter = (patch: Partial<typeof after>) =>
      onMeta((m) => ({ ...m, afterSubmit: { ...m.afterSubmit, ...patch } }));
    return (
      <SettingsSection title="After submit">
        <LabeledField label="On completion">
          <Select
            value={after.onCompletion}
            onValueChange={(v) =>
              setAfter({ onCompletion: v as FormCompletion })
            }
          >
            <SelectTrigger
              className="h-9 w-full min-w-0"
              aria-label="On completion"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {COMPLETION_OPTIONS.map(([v, l]) => (
                <SelectItem key={v} value={v}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LabeledField>
        {after.onCompletion === "message" ? (
          <LabeledField label="Thank-you message">
            <Textarea
              rows={2}
              value={display.successMessage}
              onChange={(e) =>
                onDisplay({ ...display, successMessage: e.target.value })
              }
            />
          </LabeledField>
        ) : null}
        {after.onCompletion === "redirect" ? (
          <LabeledField label="Redirect URL">
            <Input
              className="h-9"
              value={after.redirectUrl}
              placeholder="https://acme.com/welcome"
              onChange={(e) => setAfter({ redirectUrl: e.target.value })}
            />
          </LabeledField>
        ) : null}
        {after.onCompletion === "reveal" ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            After verifying, the visitor sees whether their wallet is eligible
            and, if so, their allowlist status - computed via ZK against your
            contracts.
          </p>
        ) : null}
        <label className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Enrol into automation</span>
          <Switch
            checked={after.enrolAutomation}
            onCheckedChange={(v) => setAfter({ enrolAutomation: v })}
          />
        </label>
        {after.enrolAutomation ? (
          <Select
            value={after.automationId ?? "none"}
            onValueChange={(v) =>
              setAfter({
                automationId: v === "none" ? null : v,
                automationName:
                  automations.find((a) => a.id === v)?.name ?? null,
              })
            }
          >
            <SelectTrigger
              className="h-9 w-full min-w-0"
              aria-label="Automation"
            >
              <SelectValue placeholder="Choose an automation" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {automations.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </SettingsSection>
    );
  }
);
