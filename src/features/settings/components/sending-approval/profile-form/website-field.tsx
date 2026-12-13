"use client";

import { memo } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import FieldError from "./field-error";
import type { SetDraftField } from "@/settings/types/sending-profile-form";

interface WebsiteFieldProps {
  id: string;
  value: string;
  error?: string;
  disabled: boolean;
  onChange: SetDraftField;
}

const WebsiteField = memo(function WebsiteField({
  id,
  value,
  error,
  disabled,
  onChange,
}: WebsiteFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Website</Label>
      <Input
        id={id}
        type="url"
        placeholder="https://example.xyz"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange("website", e.target.value)}
      />
      <FieldError text={error} />
    </div>
  );
});

export default WebsiteField;
