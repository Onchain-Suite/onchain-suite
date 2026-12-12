"use client";

import { memo } from "react";

import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import FieldError from "./field-error";
import { OPT_IN_MAX_LENGTH } from "@/settings/constants/sending-profile";
import type { SetDraftField } from "@/settings/types/sending-profile-form";

interface OptInFieldProps {
  id: string;
  value: string;
  error?: string;
  disabled: boolean;
  onChange: SetDraftField;
}

const OptInField = memo(function OptInField({
  id,
  value,
  error,
  disabled,
  onChange,
}: OptInFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>How do people opt in to your emails?</Label>
      <Textarea
        id={id}
        rows={3}
        maxLength={OPT_IN_MAX_LENGTH}
        placeholder="e.g. A signup form on our site with a confirmation email"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange("optInSource", e.target.value)}
      />
      <FieldError text={error} />
    </div>
  );
});

export default OptInField;
