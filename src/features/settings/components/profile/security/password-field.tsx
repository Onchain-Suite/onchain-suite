"use client";

import { useId } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import FormFieldError from "../form-field-error";

const PASSWORD_INPUT_CLASS =
  "h-12 border-border/80 bg-background text-foreground transition-all duration-300 focus:border-primary focus:ring-2 focus:ring-primary/10";

interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  error?: string;
}

/** A labelled password input with its inline error. */
const PasswordField = ({
  label,
  value,
  onChange,
  autoComplete,
  error,
}: PasswordFieldProps) => {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="space-y-3">
      <Label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type="password"
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={PASSWORD_INPUT_CLASS}
      />
      <FormFieldError id={errorId} text={error} />
    </div>
  );
};

export default PasswordField;
