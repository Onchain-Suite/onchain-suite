"use client";

import { memo } from "react";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { SendingProjectType } from "@/settings/contracts";
import type { SetDraftField } from "@/settings/types/sending-profile-form";
import {
  PROJECT_TYPE_OPTIONS,
  type SendingProfileDraft,
} from "@/settings/utils/sending-approval";

interface ProjectTypeFieldProps {
  id: string;
  value: SendingProfileDraft["projectType"];
  disabled: boolean;
  onChange: SetDraftField;
}

const ProjectTypeField = memo(function ProjectTypeField({
  id,
  value,
  disabled,
  onChange,
}: ProjectTypeFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Project type</Label>
      <Select
        value={value || undefined}
        disabled={disabled}
        onValueChange={(v) => onChange("projectType", v as SendingProjectType)}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder="Choose one" />
        </SelectTrigger>
        <SelectContent>
          {PROJECT_TYPE_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
});

export default ProjectTypeField;
