"use client";

import { memo } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import FieldError from "./field-error";
import type { SetDraftField } from "@/settings/types/sending-profile-form";

interface MonthlyVolumeFieldProps {
  id: string;
  value: string;
  error?: string;
  disabled: boolean;
  onChange: SetDraftField;
}

const MonthlyVolumeField = memo(function MonthlyVolumeField({
  id,
  value,
  error,
  disabled,
  onChange,
}: MonthlyVolumeFieldProps) {
  return (
    <div className="space-y-1.5 sm:max-w-xs">
      <Label htmlFor={id}>Emails you expect to send a month</Label>
      <Input
        id={id}
        inputMode="numeric"
        placeholder="20000"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange("expectedMonthlyVolume", e.target.value)}
      />
      <FieldError text={error} />
    </div>
  );
});

export default MonthlyVolumeField;
