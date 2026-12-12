"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { SlackAlertThreshold } from "@/integrations/contracts";
import {
  checkThreshold,
  type ThresholdDraft,
  type ThresholdErrors,
  toThresholdDraft,
} from "@/integrations/utils/slack-threshold";

export interface SlackThresholdEditorProps {
  threshold: SlackAlertThreshold | null | undefined;
  /** The alert is on, so a limit is required. */
  enabled: boolean;
  /** Saves the checked threshold; `onError` gets the server's refusal. */
  onSave: (
    threshold: SlackAlertThreshold | null,
    onError: (e: Error) => void
  ) => void;
}

interface FieldProps {
  label: string;
  value: string;
  error?: string;
  placeholder: string;
  inputMode: "decimal" | "text";
  className?: string;
  onChange: (v: string) => void;
}

function Field({
  label,
  value,
  error,
  placeholder,
  inputMode,
  className,
  onChange,
}: FieldProps) {
  const id = useId();
  return (
    <label htmlFor={id} className={`flex flex-col gap-1 ${className ?? ""}`}>
      <span className="text-xs text-muted-foreground">{label}</span>
      <Input
        id={id}
        className="h-8"
        inputMode={inputMode}
        placeholder={placeholder}
        value={value}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error ? <span className="text-xs text-destructive">{error}</span> : null}
    </label>
  );
}

/**
 * The large-transfer limit: a minimum USD value and, optionally, a token
 * contract with a minimum amount of it. Checked here first; if the server
 * still refuses, its message shows in place.
 */
export function SlackThresholdEditor({
  threshold,
  enabled,
  onSave,
}: SlackThresholdEditorProps) {
  const [draft, setDraft] = useState<ThresholdDraft>(() =>
    toThresholdDraft(threshold)
  );
  const [errors, setErrors] = useState<ThresholdErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const saved = toThresholdDraft(threshold);
  const dirty =
    draft.minUsd !== saved.minUsd ||
    draft.tokenAddress !== saved.tokenAddress ||
    draft.minTokenAmount !== saved.minTokenAmount;

  const set = (key: keyof ThresholdDraft) => (v: string) => {
    setDraft((d) => ({ ...d, [key]: v }));
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));
    setServerError(null);
  };

  const save = () => {
    const check = checkThreshold(draft, enabled);
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setServerError(null);
    onSave(check.threshold, (e) => setServerError(e.message));
  };

  return (
    <form
      className="flex flex-col gap-2 rounded-lg bg-muted/40 p-3 sm:col-span-full"
      aria-label="Large transfer limit"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="grid gap-2 sm:grid-cols-[140px_minmax(0,1fr)_160px_auto] sm:items-start">
        <Field
          label="Minimum USD value"
          placeholder="10000"
          inputMode="decimal"
          value={draft.minUsd}
          error={errors.minUsd}
          onChange={set("minUsd")}
        />
        <Field
          label="Token contract (optional)"
          placeholder="0x…"
          inputMode="text"
          value={draft.tokenAddress}
          error={errors.tokenAddress}
          onChange={set("tokenAddress")}
        />
        <Field
          label="Minimum token amount"
          placeholder="1000"
          inputMode="decimal"
          value={draft.minTokenAmount}
          error={errors.minTokenAmount}
          onChange={set("minTokenAmount")}
        />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          className="sm:mt-5"
          disabled={!dirty}
        >
          Save limit
        </Button>
      </div>
      {errors.form || serverError ? (
        <p className="text-xs text-destructive" role="alert">
          {errors.form ?? serverError}
        </p>
      ) : null}
    </form>
  );
}
