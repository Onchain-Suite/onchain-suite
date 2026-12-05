"use client";

import { useEffect, useMemo, useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { MAX_STEPS } from "../constants/form-builder";
import {
  type CaptureFieldSpec,
  type CaptureFieldType,
  type CaptureForm,
  type FormDisplaySettings,
  type FormMeta,
  readDisplaySettings,
  readFormMeta,
} from "../forms.service";
import {
  appendField,
  moveFieldWithinStep,
  stepFieldsFor,
} from "../utils/form-builder-fields";
import { removeStep, stepCount } from "../utils/steps";

/**
 * The staged (unsaved) edits of a form, seeded from the loaded form, plus the
 * field and step operations that mutate them.
 */
export function useFormBuilderDraft(form: CaptureForm | undefined) {
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [status, setStatus] = useState("draft");
  const [origins, setOrigins] = useState("");
  const [listId, setListId] = useState<string>("");
  const [fields, setFields] = useState<CaptureFieldSpec[]>([]);
  const [display, setDisplay] = useState<Required<FormDisplaySettings>>(
    readDisplaySettings(undefined)
  );
  const [meta, setMeta] = useState<FormMeta>(readFormMeta(undefined));
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!form) return;
    setName(form.name);
    setTag(form.tag ?? "");
    setStatus(form.status);
    setOrigins(form.allowedOrigins.join(", "));
    setListId(form.listId ?? "");
    setFields(form.fields.length > 0 ? form.fields : []);
    setDisplay(readDisplaySettings(form.settings));
    setMeta(readFormMeta(form.settings));
  }, [form]);

  const totalSteps = stepCount(fields, meta.steps);
  const curStep = Math.min(currentStep, totalSteps);
  const stepFields = useMemo(
    () => stepFieldsFor(fields, curStep, totalSteps),
    [fields, curStep, totalSteps]
  );

  const addStep = useStableCallback(() => {
    const next = Math.min(MAX_STEPS, totalSteps + 1);
    setMeta((m) => ({ ...m, steps: next }));
    setCurrentStep(next);
  });
  const deleteStep = useStableCallback((s: number) => {
    if (totalSteps <= 1) return;
    setFields((prev) => removeStep(prev, s));
    const next = totalSteps - 1;
    setMeta((m) => ({ ...m, steps: next }));
    setCurrentStep((c) => Math.max(1, Math.min(c > s ? c - 1 : c, next)));
  });

  const addField = useStableCallback(
    (type: CaptureFieldType, defaultLabel: string) => {
      const next = appendField(fields, type, defaultLabel, curStep, meta.type);
      if (!next) return;
      setFields(next);
      setSelectedKey(next[next.length - 1].key);
    }
  );
  const patchField = useStableCallback(
    (key: string, patch: Partial<CaptureFieldSpec>) =>
      setFields((prev) =>
        prev.map((f) => (f.key === key ? { ...f, ...patch } : f))
      )
  );
  const removeField = useStableCallback((key: string) => {
    setFields((prev) => prev.filter((f) => f.key !== key));
    setSelectedKey((cur) => (cur === key ? null : cur));
  });
  const moveField = useStableCallback((key: string, dir: -1 | 1) =>
    setFields((prev) => moveFieldWithinStep(prev, key, dir))
  );

  const selectedField = fields.find((f) => f.key === selectedKey) ?? null;

  return {
    name,
    tag,
    status,
    origins,
    listId,
    fields,
    display,
    meta,
    selectedKey,
    selectedField,
    totalSteps,
    curStep,
    stepFields,
    setName,
    setTag,
    setStatus,
    setOrigins,
    setListId,
    setDisplay,
    setMeta,
    setCurrentStep,
    setSelectedKey,
    addStep,
    deleteStep,
    addField,
    patchField,
    removeField,
    moveField,
  };
}

export type FormBuilderDraft = ReturnType<typeof useFormBuilderDraft>;
