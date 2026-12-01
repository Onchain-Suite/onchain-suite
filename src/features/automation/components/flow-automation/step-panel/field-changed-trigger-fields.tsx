"use client";

import Link from "next/link";
import { useMemo } from "react";

import "@/features/automation/components/conditions/condition-editor.css";
import { ConditionIssueList } from "@/features/automation/components/conditions/condition-issue-list";
import {
  PropertySelect,
  type PropertySelectOption,
} from "@/features/automation/components/flow-automation/property-select";
import { Field } from "@/features/automation/components/flow-automation/step-panel/panel-ui";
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
      <div className="abp-box">
        <b>No contact fields yet</b>
        <p>
          This workspace has no contact fields yet. Define one, such as points
          or passport status, and it can start a journey when it changes.
        </p>
        <Link href="/settings?tab=fields" className="abp-link">
          Go to Settings, Contact fields
        </Link>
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
      <Field label="Field">
        {fields === null ? (
          <input
            className="abp-input abp-mono"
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
          <p className="abp-warn">
            &quot;{key}&quot; is not a defined contact field. The trigger only
            fires if something still writes it.
          </p>
        ) : null}
        <ConditionIssueList issues={byField.get("key")} />
      </Field>

      {key ? (
        <Field label="When it">
          <PropertySelect
            value={choice?.id ?? ""}
            options={choices.map((c) => ({ value: c.id, label: c.label }))}
            onChange={pickChoice}
            placeholder="Pick a change"
          />
          <ConditionIssueList issues={byField.get("op")} />
        </Field>
      ) : null}

      {choice && choice.input !== "none" ? (
        <Field label={choice.input === "number" ? "Threshold" : "Value"}>
          {choice.input === "number" || choice.input === "text" ? (
            <input
              className="abp-input"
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
            <div className="abp-chips" role="group" aria-label="Values">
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
                    className={`cde-chip${on ? " cde-chip--on" : ""}`}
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
        </Field>
      ) : null}

      {summary ? (
        <p className="abp-hint">
          <b>{summary}.</b>{" "}
          {choice?.op === "crossed_above" || choice?.op === "crossed_below"
            ? "It fires once per crossing, not every time the value is above the line. A contact already over it fires again only after dropping below and crossing back."
            : "It fires once per change, when the value moves, not while it stays the same."}
        </p>
      ) : null}
    </>
  );
}
