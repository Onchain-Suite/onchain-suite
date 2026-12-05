import { memo, useCallback } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { FieldLabel } from "@/campaigns/components/campaign-form/in-app/field-label";
import type {
  InAppFieldName,
  InAppFieldSetter,
  SelectOption,
} from "@/campaigns/types/in-app-message";

interface SelectFieldProps {
  label: string;
  name: InAppFieldName;
  value: string;
  options: readonly SelectOption[];
  onSet: InAppFieldSetter;
  hint?: string;
}

/** A labelled select that writes one in-app form field. */
export const SelectField = memo(function SelectField({
  label,
  name,
  value,
  options,
  onSet,
  hint,
}: SelectFieldProps) {
  const handleChange = useCallback(
    (next: string) => onSet(name, next),
    [onSet, name]
  );

  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <Select value={value} onValueChange={handleChange}>
        <SelectTrigger className="h-10 rounded-xl">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="rounded-xl">
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint ? (
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
});
