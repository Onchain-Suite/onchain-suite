"use client";

import { memo, useId } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import FormFieldError from "../form-field-error";
import type { ProfileNameField } from "@/settings/types/profile-form";

const NAME_INPUT_CLASS =
  "h-12 border-border/80 bg-background text-foreground transition-all duration-300 focus:border-primary focus:ring-2 focus:ring-primary/10";

interface ProfileNameFieldsProps {
  firstName: string;
  lastName: string;
  /** Shown under the pair when neither name has a character. */
  error?: string;
  onChange: (field: ProfileNameField, value: string) => void;
}

const ProfileNameFields = memo(function ProfileNameFields({
  firstName,
  lastName,
  error,
  onChange,
}: ProfileNameFieldsProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const invalid = error ? true : undefined;
  const describedBy = error ? errorId : undefined;

  return (
    <div className="space-y-3">
      <div className="grid gap-4 sm:grid-cols-2 lg:gap-6">
        <div className="space-y-3">
          <Label
            htmlFor={`${id}-first`}
            className="text-sm font-medium text-foreground"
          >
            First name
          </Label>
          <Input
            id={`${id}-first`}
            value={firstName}
            onChange={(e) => onChange("firstName", e.target.value)}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={NAME_INPUT_CLASS}
          />
        </div>
        <div className="space-y-3">
          <Label
            htmlFor={`${id}-last`}
            className="text-sm font-medium text-foreground"
          >
            Last name
          </Label>
          <Input
            id={`${id}-last`}
            value={lastName}
            onChange={(e) => onChange("lastName", e.target.value)}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={NAME_INPUT_CLASS}
          />
        </div>
      </div>
      <FormFieldError id={errorId} text={error} />
    </div>
  );
});

export default ProfileNameFields;
