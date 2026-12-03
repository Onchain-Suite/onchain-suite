"use client";

import { useMemo } from "react";

import { chipClass, CONDITION_PAIR_CLASS } from "./condition-classes";
import {
  PROPERTY_INPUT_CLASS,
  PropertySelect,
  type PropertySelectOption,
} from "@/features/automation/components/flow-automation/property-select";
import type { FieldOp } from "@/features/automation/contracts/conditions";
import type { ContactFieldDefinition } from "@/features/automation/contracts/contact-fields";
import type { FieldLeafDraft } from "@/features/automation/utils/conditions/condition-draft";
import {
  coerceFieldOp,
  FIELD_OP_LABELS,
  fieldValueInput,
  operatorsForFieldType,
} from "@/features/automation/utils/conditions/field-operators";

/** Field, operator and value for one "a field matches" row. */
export function FieldLeafFields({
  leaf,
  fields,
  onChange,
}: {
  leaf: FieldLeafDraft;
  fields: readonly ContactFieldDefinition[];
  onChange: (next: FieldLeafDraft) => void;
}) {
  const field = fields.find((f) => f.key === leaf.key);
  const type = field?.type;

  const fieldOptions = useMemo<PropertySelectOption[]>(() => {
    const options = fields.map((f) => ({
      value: f.key,
      label: f.label,
      hint: f.label === f.key ? f.type : `${f.key} · ${f.type}`,
    }));
    // A rule on a field that has since been deleted still has to show what it
    // is about; the backend warns about it, the editor must not hide it.
    if (leaf.key && !fields.some((f) => f.key === leaf.key)) {
      options.unshift({
        value: leaf.key,
        label: leaf.key,
        hint: "Not a defined field",
      });
    }
    return options;
  }, [fields, leaf.key]);

  const opOptions = useMemo<PropertySelectOption[]>(() => {
    const ops = operatorsForFieldType(type);
    const list = ops.includes(leaf.op) ? ops : [leaf.op, ...ops];
    return list.map((op) => ({ value: op, label: FIELD_OP_LABELS[op] }));
  }, [type, leaf.op]);

  const pickField = (key: string) => {
    const nextType = fields.find((f) => f.key === key)?.type;
    onChange({
      ...leaf,
      key,
      op: coerceFieldOp(leaf.op, nextType),
      // A value typed for one field means nothing for another.
      value: key === leaf.key ? leaf.value : "",
      values: key === leaf.key ? leaf.values : [],
    });
  };

  const input = fieldValueInput(type, leaf.op);
  const enumOptions = field?.options ?? [];
  const hasValue = input !== "none" && input !== "options";

  return (
    <>
      <PropertySelect
        value={leaf.key}
        options={fieldOptions}
        onChange={pickField}
        placeholder="Pick a field"
      />
      <div className={hasValue ? CONDITION_PAIR_CLASS : undefined}>
        <PropertySelect
          value={leaf.op}
          options={opOptions}
          onChange={(op) => onChange({ ...leaf, op: op as FieldOp })}
        />
        {input === "text" || input === "number" || input === "list" ? (
          <input
            className={PROPERTY_INPUT_CLASS}
            aria-label="Value"
            inputMode={input === "number" ? "decimal" : undefined}
            placeholder={input === "list" ? "gold, silver" : "Value"}
            value={leaf.value}
            onChange={(e) => onChange({ ...leaf, value: e.target.value })}
          />
        ) : input === "date" ? (
          <input
            type="date"
            className={PROPERTY_INPUT_CLASS}
            aria-label="Date"
            value={leaf.value.slice(0, 10)}
            onChange={(e) => onChange({ ...leaf, value: e.target.value })}
          />
        ) : input === "option" ? (
          <PropertySelect
            value={leaf.value}
            options={enumOptions}
            onChange={(value) => onChange({ ...leaf, value })}
            placeholder="Pick a value"
          />
        ) : null}
      </div>
      {input === "options" ? (
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Values"
        >
          {enumOptions.map((option) => {
            const on = leaf.values.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={on}
                className={chipClass(on)}
                onClick={() =>
                  onChange({
                    ...leaf,
                    values: on
                      ? leaf.values.filter((v) => v !== option.value)
                      : [...leaf.values, option.value],
                  })
                }
              >
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
