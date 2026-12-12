"use client";

import { useId } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import type {
  MigrateConsent,
  MigrateDuplicates,
  MigrateSettings,
} from "@/integrations/contracts";

const DUPLICATES: readonly {
  value: MigrateDuplicates;
  label: string;
  hint: string;
}[] = [
  {
    value: "update",
    label: "Update",
    hint: "Overwrite with the values from the source.",
  },
  {
    value: "fill_empty",
    label: "Fill in blanks",
    hint: "Keep what's here; add only what's missing.",
  },
  { value: "skip", label: "Skip", hint: "Leave existing contacts untouched." },
];

const CONSENT: readonly {
  value: MigrateConsent;
  label: string;
  hint: string;
}[] = [
  {
    value: "keep",
    label: "Keep their status",
    hint: "Subscribed stays subscribed, unsubscribed stays unsubscribed.",
  },
  {
    value: "double_opt_in",
    label: "Mark as pending double opt-in (no confirmation email is sent yet)",
    hint: "New contacts stay pending and can't be mailed.",
  },
];

export interface RulesStepProps {
  connector: string;
  value: MigrateSettings;
  onChange: (patch: Partial<MigrateSettings>) => void;
}

/** Step 3: what happens to people already here, the tag, and consent. */
export function RulesStep({ connector, value, onChange }: RulesStepProps) {
  const ids = useId();
  return (
    <div className="space-y-4 text-sm">
      <fieldset className="space-y-2">
        <legend className="text-xs font-medium text-foreground">
          When a contact already exists
        </legend>
        <RadioGroup
          value={value.duplicates}
          onValueChange={(v) => {
            const o = DUPLICATES.find((x) => x.value === v);
            if (o) onChange({ duplicates: o.value });
          }}
        >
          {DUPLICATES.map((o) => (
            <div key={o.value} className="flex items-start gap-2">
              <RadioGroupItem
                id={`${ids}-dup-${o.value}`}
                value={o.value}
                className="mt-0.5"
              />
              <Label
                htmlFor={`${ids}-dup-${o.value}`}
                className="flex flex-col items-start gap-0.5 font-normal"
              >
                <span className="text-foreground">{o.label}</span>
                <span className="text-xs text-muted-foreground">{o.hint}</span>
              </Label>
            </div>
          ))}
        </RadioGroup>
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor={`${ids}-tag`} className="text-xs">
          Tag every imported contact
          <span className="ml-1 font-normal text-muted-foreground">
            optional
          </span>
        </Label>
        <Input
          id={`${ids}-tag`}
          value={value.sourceTag ?? ""}
          placeholder={`from-${connector}`}
          maxLength={64}
          onChange={(e) => onChange({ sourceTag: e.target.value })}
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-xs font-medium text-foreground">Consent</legend>
        <RadioGroup
          value={value.consent}
          onValueChange={(v) => {
            const o = CONSENT.find((x) => x.value === v);
            if (o) onChange({ consent: o.value });
          }}
        >
          {CONSENT.map((o) => (
            <div key={o.value} className="flex items-start gap-2">
              <RadioGroupItem
                id={`${ids}-consent-${o.value}`}
                value={o.value}
                className="mt-0.5"
              />
              <Label
                htmlFor={`${ids}-consent-${o.value}`}
                className="flex flex-col items-start gap-0.5 font-normal"
              >
                <span className="text-foreground">{o.label}</span>
                <span className="text-xs text-muted-foreground">{o.hint}</span>
              </Label>
            </div>
          ))}
        </RadioGroup>
      </fieldset>
    </div>
  );
}
