"use client";

import { memo } from "react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { SAMPLE_MODE_OPTIONS } from "@/settings/constants/sending-profile";
import type { SetDraftField } from "@/settings/types/sending-profile-form";
import type { SendingProfileDraft } from "@/settings/utils/sending-approval";

interface SampleEmailFieldProps {
  /** Names the radio group. */
  id: string;
  mode: SendingProfileDraft["sampleMode"];
  designId: string;
  html: string;
  /** A sample is already on file (the HTML itself is never sent back). */
  hasSampleHtml: boolean;
  disabled: boolean;
  onChange: SetDraftField;
}

const SampleEmailField = memo(function SampleEmailField({
  id,
  mode,
  designId,
  html,
  hasSampleHtml,
  disabled,
  onChange,
}: SampleEmailFieldProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-foreground">
        A sample email
      </legend>
      <div className="flex gap-4 text-sm">
        {SAMPLE_MODE_OPTIONS.map((option) => (
          <label key={option.value} className="flex items-center gap-2">
            <input
              type="radio"
              name={id}
              checked={mode === option.value}
              disabled={disabled}
              onChange={() => onChange("sampleMode", option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
      {mode === "design" ? (
        <Input
          aria-label="Design ID"
          placeholder="The ID of a campaign or template design"
          value={designId}
          disabled={disabled}
          onChange={(e) => onChange("sampleDesignId", e.target.value)}
        />
      ) : (
        <Textarea
          aria-label="Sample email HTML"
          rows={4}
          placeholder="<html>…</html>"
          value={html}
          disabled={disabled}
          onChange={(e) => onChange("sampleHtml", e.target.value)}
        />
      )}
      {hasSampleHtml && mode === "html" ? (
        <p className="text-xs text-muted-foreground">
          We have a sample already. Paste new HTML only to replace it.
        </p>
      ) : null}
    </fieldset>
  );
});

export default SampleEmailField;
