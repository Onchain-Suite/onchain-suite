"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import type { ConnectorField } from "@/integrations/types/connectors";

export interface ConnectorFieldInputProps {
  id: string;
  field: ConnectorField;
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
}

/**
 * One credential field as its kind wants it: a password input for a secret,
 * a textarea for one that spans lines (a PEM key), a select for a fixed
 * choice, a plain input otherwise.
 */
export function ConnectorFieldInput({
  id,
  field,
  value,
  invalid,
  onChange,
}: ConnectorFieldInputProps) {
  if (field.type === "select") {
    return (
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} aria-invalid={invalid || undefined}>
          <SelectValue placeholder={field.placeholder ?? "Choose…"} />
        </SelectTrigger>
        <SelectContent>
          {(field.options ?? []).map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (field.multiline) {
    return (
      <Textarea
        id={id}
        rows={4}
        autoComplete="off"
        spellCheck={false}
        placeholder={field.placeholder}
        value={value}
        aria-invalid={invalid || undefined}
        className="font-mono text-xs"
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  return (
    <Input
      id={id}
      type={field.type === "secret" ? "password" : "text"}
      autoComplete="off"
      spellCheck={false}
      placeholder={field.placeholder}
      value={value}
      aria-invalid={invalid || undefined}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
