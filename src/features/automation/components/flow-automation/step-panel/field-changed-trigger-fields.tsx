"use client";

import { useMemo } from "react";

import {
  PROPERTY_HINT_CLASS,
  PROPERTY_INPUT_CLASS,
  PropertySelect,
  type PropertySelectOption,
} from "../property-select";
import { PanelField } from "./panel-field";
import {
  chipClass,
  CONDITION_WARN_CLASS,
} from "@/features/automation/components/conditions/condition-classes";
import { ConditionIssueList } from "@/features/automation/components/conditions/condition-issue-list";
import type { ContactFieldDefinition } from "@/features/automation/contracts/contact-fields";
import type { BuilderIssue } from "@/features/automation/utils/builder-issues";
import {
  fieldTriggerChoices,
  fieldTriggerSummary,
  parseTriggerNumber,
  readFieldTriggerChoice,
  writeFieldTriggerChoice,
} from "@/features/automation/utils/data-steps/field-trigger";
import { sortIssuesByField } from "@/features/automation/utils/data-steps/step-issues";

const FIELD_OF: Record<string, string> = {
  key: "key",
  op: "op",
  value: "value",
};

/** `FIELD_TRIGGER_KEY_MISSING` → the field picker, and so on. */
const fieldForCode = (code: string): string | null => {
  if (code.startsWith("FIELD_TRIGGER_KEY")) return "key";
  if (code.startsWith("FIELD_TRIGGER_OP")) return "op";
  if (code.startsWith("FIELD_TRIGGER_VALUE")) return "value";
  return null;
};

const listText = (value: unknown): string[] =>
  Array.isArray(value) ? value.map((v) => String(v)) : [];

/**
 * "Contact field changes": pick a field, how it changes, and the value the
 * change is about when it needs one. The choices follow the field's type, so
 * a threshold is only ever offered on a number.
 */
export function FieldChangedTriggerFields({
  data,
  fields,
  issues,
  onChange,
}: {
  data: Record<string, unknown>;
  /** Defined contact fields; null when this backend cannot list them. */
  fields: ContactFieldDefinition[] | null;
  /** This trigger's issues. */
  issues: readonly BuilderIssue[];
  onChange: (patch: Record<string, unknown>) => void;
}) {
  const key = typeof data.key === "string" ? data.key : "";
  const field = fields?.find((f) => f.key === key);
  const type = field?.type;
  const choice = readFieldTriggerChoice(data, type);
  const choices = fieldTriggerChoices(type);

  const { byField, step } = useMemo(
    () => sortIssuesByField(issues, (k) => FIELD_OF[k] ?? null, fieldForCode),
    [issues]
  );

  const fieldOptions = useMemo<PropertySelectOption[]>(() => {
    const options = (fields ?? []).map((f) => ({
      value: f.key,
      label: f.label,
      hint: f.label === f.key ? f.type : `${f.key} · ${f.type}`,
    }));
    if (key && !options.some((o) => o.value === key)) {
      options.unshift({ value: key, label: key, hint: "Not a defined field" });
    }
    return options;
  }, [fields, key]);

  if (fields !== null && fields.length === 0 && !key) {
    return (
      <div className="space-y-1 rounded-xl border border-dashed border-border bg-muted/30 p-3">
        <p className="text-sm font-medium text-foreground">
          No contact fields yet
        </p>
        <p className={PROPERTY_HINT_CLASS}>
          This workspace has no contact fields yet. Once your app saves one on
          its contacts, such as points or passport status, it can start a
          journey when it changes.
        </p>
      </div>
    );
  }

  const pickField = (next: string) => {
    if (next === key) return;
    const nextType = fields?.find((f) => f.key === next)?.type;
    // Keep the change type only when the new field offers it; a value typed
    // for one field means nothing for another.
    const kept = choice
      ? writeFieldTriggerChoice(data, nextType, choice.id)
      : null;
    onChange({
      key: next,
      op: kept?.op ?? "changed",
      value: kept && choice?.fixed !== undefined ? kept.value : undefined,
    });
  };

  const pickChoice = (id: string) => {
    const next = writeFieldTriggerChoice(data, type, id);
    if (next) onChange(next);
  };

  const enumOptions = field?.options ?? [];
  const picked = listText(data.value);
  const summary = fieldTriggerSummary(data, field?.label);

  return (
    <>
      <ConditionIssueList issues={step} />
      <PanelField label="Field">
        {fields === null ? (
          <input
            className={`${PROPERTY_INPUT_CLASS} font-mono`}
            aria-label="Field key"
            placeholder="points"
            value={key}
            onChange={(e) => onChange({ key: e.target.value.trim() })}
          />
        ) : (
          <PropertySelect
            value={key}
            options={fieldOptions}
            onChange={pickField}
            placeholder="Pick a field"
          />
        )}
        {fields !== null && key && !field ? (
          <p className={CONDITION_WARN_CLASS}>
            &quot;{key}&quot; is not a defined contact field. The trigger only
            fires if something still writes it.
          </p>
        ) : null}
        <ConditionIssueList issues={byField.get("key")} />
      </PanelField>

      {key ? (
        <PanelField label="When it">
          <PropertySelect
            value={choice?.id ?? ""}
            options={choices.map((c) => ({ value: c.id, label: c.label }))}
            onChange={pickChoice}
            placeholder="Pick a change"
          />
          <ConditionIssueList issues={byField.get("op")} />
        </PanelField>
      ) : null}

      {choice && choice.input !== "none" ? (
        <PanelField label={choice.input === "number" ? "Threshold" : "Value"}>
          {choice.input === "number" || choice.input === "text" ? (
            <input
              className={PROPERTY_INPUT_CLASS}
              aria-label="Value"
              inputMode={choice.input === "number" ? "decimal" : undefined}
              placeholder={choice.input === "number" ? "1000" : "complete"}
              value={
                data.value === undefined || data.value === null
                  ? ""
                  : String(data.value)
              }
              onChange={(e) =>
                onChange({
                  value:
                    choice.input === "number"
                      ? parseTriggerNumber(e.target.value)
                      : e.target.value.trim() === ""
                        ? undefined
                        : e.target.value,
                })
              }
            />
          ) : choice.input === "option" ? (
            <PropertySelect
              value={typeof data.value === "string" ? data.value : ""}
              options={enumOptions}
              onChange={(value) => onChange({ value })}
              placeholder="Pick a value"
            />
          ) : (
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Values"
            >
              {enumOptions.map((option) => {
                const on = picked.includes(option.value);
                const next = on
                  ? picked.filter((v) => v !== option.value)
                  : [...picked, option.value];
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={on}
                    className={chipClass(on)}
                    onClick={() =>
                      onChange({ value: next.length ? next : undefined })
                    }
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          )}
          <ConditionIssueList issues={byField.get("value")} />
        </PanelField>
      ) : null}

      {summary ? (
        <p className={PROPERTY_HINT_CLASS}>
          <span className="font-medium text-foreground">{summary}.</span>{" "}
          {choice?.op === "crossed_above" || choice?.op === "crossed_below"
            ? "It fires once per crossing, not every time the value is above the line. A contact already over it fires again only after dropping below and crossing back."
            : "It fires once per change, when the value moves, not while it stays the same."}
        </p>
      ) : null}
    </>
  );
}
