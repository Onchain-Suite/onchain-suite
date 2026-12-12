"use client";

import { memo } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { ProfileNameField } from "@/settings/types/profile-form";

const NAME_INPUT_CLASS =
  "h-12 border-border/80 bg-background text-foreground transition-all duration-300 focus:border-primary focus:ring-2 focus:ring-primary/10";

interface ProfileNameFieldsProps {
  firstName: string;
  lastName: string;
  onChange: (field: ProfileNameField, value: string) => void;
}

const ProfileNameFields = memo(function ProfileNameFields({
  firstName,
  lastName,
  onChange,
}: ProfileNameFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:gap-6">
      <div className="space-y-3">
        <Label className="text-sm font-medium text-foreground">
          First name
        </Label>
        <Input
          value={firstName}
          onChange={(e) => onChange("firstName", e.target.value)}
          className={NAME_INPUT_CLASS}
        />
      </div>
      <div className="space-y-3">
        <Label className="text-sm font-medium text-foreground">Last name</Label>
        <Input
          value={lastName}
          onChange={(e) => onChange("lastName", e.target.value)}
          className={NAME_INPUT_CLASS}
        />
      </div>
    </div>
  );
});

export default ProfileNameFields;
