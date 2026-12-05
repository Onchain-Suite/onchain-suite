"use client";

import { Cancel01Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  FIELDS,
  isPresenceOperator,
  operatorsForField,
  type Rule,
} from "@/intelligence/utils/segment-builder";

const XMarkIcon = hugeicon(Cancel01Icon, "XMarkIcon");

export interface RuleSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
  ariaLabel: string;
}

// Themed dropdown built on the Radix Select primitive so the menu matches the
// app's dark surfaces (a native <select> renders the OS menu, which looks
// out of place). Keyboard + a11y come from Radix.
export function RuleSelect({
  value,
  onChange,
  options,
  className,
  ariaLabel,
}: RuleSelectProps) {
  return (
    <div className={className}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          aria-label={ariaLabel}
          className="h-9 w-full rounded-lg border-border bg-background"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export interface SegmentRuleRowProps {
  rule: Rule;
  prefix: string;
  onFieldChange: (field: string) => void;
  onChange: (key: keyof Rule, value: string) => void;
  onRemove: () => void;
}

/** One editable rule: field, operator, value, remove. */
export function SegmentRuleRow({
  rule,
  prefix,
  onFieldChange,
  onChange,
  onRemove,
}: SegmentRuleRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-background/40 p-2">
      <span className="w-10 shrink-0 pl-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {prefix}
      </span>
      <RuleSelect
        ariaLabel="Rule field"
        value={rule.field}
        onChange={onFieldChange}
        options={FIELDS}
        className="min-w-36 flex-1"
      />
      <RuleSelect
        ariaLabel="Rule operator"
        value={rule.operator}
        onChange={(v) => onChange("operator", v)}
        options={operatorsForField(rule.field)}
        className="w-40"
      />
      {isPresenceOperator(rule.operator) ? (
        // "is known" / "is unknown" take no value.
        <span className="min-w-24 flex-1" />
      ) : (
        <input
          value={rule.value}
          onChange={(e) => onChange("value", e.target.value)}
          aria-label="Rule value"
          inputMode="decimal"
          placeholder={rule.operator === "within_days" ? "Days" : "Value"}
          className="h-9 min-w-24 flex-1 rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        />
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove rule"
        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <XMarkIcon aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}
