"use client";

import { memo } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type {
  MigrateFieldMapping,
  MigrateSourceField,
} from "@/integrations/contracts";
import {
  customTargetFor,
  FIELD_TARGETS,
  isCustomTarget,
  targetLabel,
} from "@/integrations/utils/migrate-settings";

/** Radix Select wants a string for every item; this one means "skip". */
const SKIP = "__skip__";

export interface FieldMapRowProps {
  field: MigrateSourceField;
  mapping: MigrateFieldMapping;
  onChange: (next: MigrateFieldMapping) => void;
}

/**
 * One source field: its label and a sample value, then where it lands here.
 * Skip, a standard field, the custom field it already maps to, or a new
 * custom field named after it. Memoized: a long list re-renders one row.
 */
export const FieldMapRow = memo(function FieldMapRow({
  field,
  mapping,
  onChange,
}: FieldMapRowProps) {
  const created = customTargetFor(field.label);
  const current = mapping.target;
  const customs = [created];
  if (isCustomTarget(current) && current !== created) customs.unshift(current);

  const select = (v: string) => {
    if (v === SKIP) {
      onChange({ source: field.key, target: null, createField: false });
      return;
    }
    onChange({
      source: field.key,
      target: v,
      createField: v === created || (isCustomTarget(v) && mapping.createField),
    });
  };

  return (
    <div className="grid grid-cols-1 items-center gap-2 py-2 sm:grid-cols-[minmax(0,1fr)_12rem]">
      <div className="min-w-0">
        <p className="truncate text-sm text-foreground">{field.label}</p>
        <p className="truncate text-xs text-muted-foreground">
          {field.sample ? `e.g. ${field.sample}` : "No sample value"}
        </p>
      </div>
      <Select value={current ?? SKIP} onValueChange={select}>
        <SelectTrigger
          aria-label={`Where ${field.label} goes`}
          className="w-full"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={SKIP}>Skip this field</SelectItem>
          <SelectSeparator />
          {FIELD_TARGETS.map((t) => (
            <SelectItem key={t.value} value={t.value}>
              {t.label}
            </SelectItem>
          ))}
          <SelectSeparator />
          {customs.map((c) => (
            <SelectItem key={c} value={c}>
              {c === created
                ? `New field: ${targetLabel(c)}`
                : `Custom: ${targetLabel(c)}`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
});
