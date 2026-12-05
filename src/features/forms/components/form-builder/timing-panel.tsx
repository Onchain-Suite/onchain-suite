import { InformationCircleIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { Icon } from "@/components/common";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { LabeledField } from "./labeled-field";
import {
  FREQ_OPTIONS,
  PAGE_OPTIONS,
  TRIGGER_OPTIONS,
} from "@/forms/constants/form-builder";
import { timingApplies } from "@/forms/forms.catalog";
import type { FormMeta, FormTiming, FormTrigger } from "@/forms/forms.service";

interface TimingPanelProps {
  meta: FormMeta;
  onTiming: (t: FormTiming) => void;
}

export const TimingPanel = memo(function TimingPanel({
  meta,
  onTiming,
}: TimingPanelProps) {
  const t = meta.timing;
  const set = (patch: Partial<FormTiming>) => onTiming({ ...t, ...patch });
  const applies = timingApplies(meta.style, meta.surface);
  return (
    <div className="space-y-3">
      <LabeledField label="Where it shows">
        <Select
          value={t.pages}
          onValueChange={(v) => set({ pages: v })}
          disabled={meta.surface === "hosted"}
        >
          <SelectTrigger
            className="h-9 w-full min-w-0"
            aria-label="Where it shows"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAGE_OPTIONS.map((p) => (
              <SelectItem key={p} value={p}>
                {p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </LabeledField>
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <Icon
          icon={InformationCircleIcon}
          className="mt-0.5 size-3.5 shrink-0"
        />
        {meta.surface === "hosted"
          ? "Hosted pages open from their own link - timing rules below don't apply."
          : "Inline forms show in place - timing rules apply to overlays (Pop-up, Slide-in, Hello bar)."}
      </p>
      {applies ? (
        <>
          <LabeledField label="When it appears">
            <Select
              value={t.trigger}
              onValueChange={(v) => set({ trigger: v as FormTrigger })}
            >
              <SelectTrigger
                className="h-9 w-full min-w-0"
                aria-label="When it appears"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TRIGGER_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </LabeledField>
          {t.trigger === "delay" ? (
            <LabeledField label="Delay (seconds)">
              <Input
                type="number"
                min={0}
                value={t.delay}
                onChange={(e) => set({ delay: Number(e.target.value) })}
                className="h-9"
              />
            </LabeledField>
          ) : null}
          {t.trigger === "scroll" ? (
            <LabeledField label="Scroll depth (%)">
              <Input
                type="number"
                min={0}
                max={100}
                value={t.scroll}
                onChange={(e) => set({ scroll: Number(e.target.value) })}
                className="h-9"
              />
            </LabeledField>
          ) : null}
          <LabeledField label="Frequency">
            <Select value={t.freq} onValueChange={(v) => set({ freq: v })}>
              <SelectTrigger
                className="h-9 w-full min-w-0"
                aria-label="Frequency"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FREQ_OPTIONS.map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </LabeledField>
        </>
      ) : null}
    </div>
  );
});
