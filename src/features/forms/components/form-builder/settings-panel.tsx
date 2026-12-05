import { ShieldCheckIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { Icon } from "@/components/common";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import { cn } from "@/lib/utils";

import { LabeledField } from "./labeled-field";
import { SegmentedControl } from "./segmented-control";
import { SettingsAfterSubmitSection } from "./settings-after-submit-section";
import { SettingsSection } from "./settings-section";
import { SettingsTypeSection } from "./settings-type-section";
import {
  ACCENT_SWATCHES,
  BG_OPTIONS,
  BUTTON_OPTIONS,
  CORNER_OPTIONS,
} from "@/forms/forms.catalog";
import type {
  CaptureFieldSpec,
  FormAppearance,
  FormDisplaySettings,
  FormMeta,
} from "@/forms/forms.service";
import type { NamedOption } from "@/forms/types/form-builder";

interface SettingsPanelProps {
  name: string;
  tag: string;
  origins: string;
  listId: string;
  lists: NamedOption[];
  automations: NamedOption[];
  display: Required<FormDisplaySettings>;
  meta: FormMeta;
  fields: CaptureFieldSpec[];
  onName: (v: string) => void;
  onTag: (v: string) => void;
  onOrigins: (v: string) => void;
  onListId: (v: string) => void;
  onDisplay: (d: Required<FormDisplaySettings>) => void;
  onMeta: (updater: (m: FormMeta) => FormMeta) => void;
}

export const SettingsPanel = memo(function SettingsPanel({
  name,
  tag,
  origins,
  listId,
  lists,
  automations,
  display,
  meta,
  fields,
  onName,
  onTag,
  onOrigins,
  onListId,
  onDisplay,
  onMeta,
}: SettingsPanelProps) {
  const app = meta.appearance;
  const setApp = (patch: Partial<FormAppearance>) =>
    onMeta((m) => ({ ...m, appearance: { ...m.appearance, ...patch } }));
  const setDisp = (patch: Partial<FormDisplaySettings>) =>
    onDisplay({ ...display, ...patch });

  return (
    <div className="space-y-4">
      <SettingsTypeSection meta={meta} fields={fields} onMeta={onMeta} />

      <SettingsSection title="Header">
        <LabeledField label="Brand name">
          <Input
            className="h-9"
            value={display.brandName}
            placeholder="Acme"
            onChange={(e) => setDisp({ brandName: e.target.value })}
          />
        </LabeledField>
        <LabeledField label="Title">
          <Input
            className="h-9"
            value={display.headline}
            onChange={(e) => setDisp({ headline: e.target.value })}
          />
        </LabeledField>
        <LabeledField label="Subtitle">
          <Textarea
            rows={2}
            value={display.description}
            onChange={(e) => setDisp({ description: e.target.value })}
          />
        </LabeledField>
      </SettingsSection>

      <SettingsSection title="Style">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Accent</Label>
          <div className="flex gap-2">
            {ACCENT_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Accent ${c}`}
                onClick={() => setApp({ accent: c })}
                style={{ backgroundColor: c }}
                className={cn(
                  "size-7 rounded-full ring-offset-2 ring-offset-background",
                  app.accent === c
                    ? "ring-2 ring-foreground"
                    : "ring-1 ring-border"
                )}
              />
            ))}
          </div>
        </div>
        <SegmentedControl
          label="Background"
          value={app.bg}
          options={BG_OPTIONS}
          onChange={(v) => setApp({ bg: v as FormAppearance["bg"] })}
        />
        <SegmentedControl
          label="Corners"
          value={app.corners}
          options={CORNER_OPTIONS}
          onChange={(v) => setApp({ corners: v as FormAppearance["corners"] })}
        />
        <SegmentedControl
          label="Button"
          value={app.button}
          options={BUTTON_OPTIONS}
          onChange={(v) => setApp({ button: v as FormAppearance["button"] })}
        />
        <label className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Hero image</span>
          <Switch
            checked={app.hero}
            onCheckedChange={(v) => setApp({ hero: v })}
          />
        </label>
      </SettingsSection>

      <SettingsSection title="Consent & verification">
        {meta.type === "identity" ? (
          <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
            <Icon
              icon={ShieldCheckIcon}
              className="mt-0.5 size-3.5 shrink-0 text-primary"
            />
            Identity forms verify the wallet↔email link with a ZK proof at
            submit - no extra confirmation email needed.
          </p>
        ) : (
          <label className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Double opt-in (email confirm)
            </span>
            <Switch
              checked={meta.doubleOptIn}
              onCheckedChange={(v) => onMeta((m) => ({ ...m, doubleOptIn: v }))}
            />
          </label>
        )}
      </SettingsSection>

      <SettingsSection title="Where contacts land">
        <LabeledField label="Add subscribers to list">
          <Select
            value={listId || "none"}
            onValueChange={(v) => onListId(v === "none" ? "" : v)}
          >
            <SelectTrigger
              className="h-9 w-full min-w-0"
              aria-label="Add subscribers to list"
            >
              <SelectValue placeholder="No list" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No list</SelectItem>
              {lists.map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LabeledField>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Everyone who submits joins this list. Use lists to target campaigns
          and trigger automations.
        </p>
        <LabeledField label="Auto-tag new contacts">
          <Input
            className="h-9"
            value={tag}
            placeholder="season-2"
            onChange={(e) => onTag(e.target.value)}
          />
        </LabeledField>
      </SettingsSection>

      <SettingsAfterSubmitSection
        meta={meta}
        display={display}
        automations={automations}
        onDisplay={onDisplay}
        onMeta={onMeta}
      />

      <SettingsSection title="Advanced">
        <LabeledField label="Form name">
          <Input
            className="h-9"
            value={name}
            onChange={(e) => onName(e.target.value)}
          />
        </LabeledField>
        {meta.surface === "widget" ? (
          <LabeledField label="Allowed origins">
            <Input
              className="h-9"
              value={origins}
              placeholder="https://acme.xyz"
              onChange={(e) => onOrigins(e.target.value)}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Comma-separated. Leave empty to allow any origin.
            </p>
          </LabeledField>
        ) : null}
      </SettingsSection>
    </div>
  );
});
