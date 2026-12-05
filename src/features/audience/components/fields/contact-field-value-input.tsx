"use client";

import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import type { ContactFieldDefinition } from "@/audience/contracts";
import {
  type FieldDraft,
  parseFieldDate,
  toFieldDate,
} from "@/audience/utils/contact-fields";

/** Radix Select reserves "" for "no selection", so "no value" needs a token. */
const NONE = "__none__";

type InputField = Pick<ContactFieldDefinition, "type" | "options" | "label">;

function ClearButton({ onClear }: { onClear: () => void }) {
  return (
    <button
      type="button"
      onClick={onClear}
      className="shrink-0 text-xs text-muted-foreground hover:text-foreground"
    >
      Clear
    </button>
  );
}

export interface ContactFieldValueInputProps {
  id: string;
  field: InputField;
  draft: FieldDraft;
  onChange: (next: FieldDraft) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

/**
 * One typed input for a contact field value: number, switch, date picker,
 * select for `enum`, text otherwise. Used for a contact's value and for a
 * definition's default. Holds no state; the caller owns the draft.
 */
export function ContactFieldValueInput({
  id,
  field,
  draft,
  onChange,
  disabled,
  invalid,
  describedBy,
}: ContactFieldValueInputProps) {
  const aria = {
    "aria-invalid": invalid ? true : undefined,
    "aria-describedby": describedBy,
  };

  if (field.type === "boolean") {
    return (
      <div className="flex h-9 items-center gap-3">
        <Switch
          id={id}
          checked={draft === true}
          onCheckedChange={(v) => onChange(v)}
          disabled={disabled}
          {...aria}
        />
        <span className="text-sm text-muted-foreground">
          {draft === null ? "Not set" : draft ? "Yes" : "No"}
        </span>
        {draft !== null && !disabled ? (
          <ClearButton onClear={() => onChange(null)} />
        ) : null}
      </div>
    );
  }

  const text = typeof draft === "string" ? draft : "";

  if (field.type === "enum") {
    return (
      <Select
        value={text === "" ? NONE : text}
        onValueChange={(v) => onChange(v === NONE ? "" : v)}
        disabled={disabled}
      >
        <SelectTrigger id={id} className="w-full" {...aria}>
          <SelectValue placeholder="No value" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>No value</SelectItem>
          {field.options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
          {text !== "" && !field.options.includes(text) ? (
            // A stored value the options no longer list still shows.
            <SelectItem value={text}>{text}</SelectItem>
          ) : null}
        </SelectContent>
      </Select>
    );
  }

  if (field.type === "date") {
    const date = text ? (parseFieldDate(text) ?? undefined) : undefined;
    return (
      <div id={id} className="flex items-center gap-2" {...aria}>
        {disabled ? (
          <Input value={date ? date.toLocaleDateString() : ""} disabled />
        ) : (
          <>
            <DatePicker
              date={date}
              setDate={(d) => onChange(d ? toFieldDate(d) : "")}
              placeholder="No date"
            />
            {date ? <ClearButton onClear={() => onChange("")} /> : null}
          </>
        )}
      </div>
    );
  }

  return (
    <Input
      id={id}
      type={field.type === "number" ? "number" : "text"}
      inputMode={field.type === "number" ? "decimal" : undefined}
      step={field.type === "number" ? "any" : undefined}
      value={text}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      placeholder="No value"
      className={field.type === "number" ? "tabular-nums" : undefined}
      {...aria}
    />
  );
}
