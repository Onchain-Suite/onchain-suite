"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

import { ContactFieldValueText } from "./contact-field-value";
import { ContactFieldValueInput } from "./contact-field-value-input";
import { ContactFieldsError } from "@/audience/contact-fields.service";
import type {
  ContactFieldDefinition,
  ContactFieldValues,
} from "@/audience/contracts";
import {
  useCanEditContactFields,
  useContactFields,
} from "@/audience/hooks/use-contact-fields";
import { useSaveProfileFields } from "@/audience/hooks/use-save-profile-fields";
import { contactFieldErrorMessage } from "@/audience/utils/contact-field-errors";
import {
  coerceFieldDraft,
  draftFromValue,
  type FieldDraft,
  sameFieldValue,
} from "@/audience/utils/contact-fields";

type Drafts = Record<string, FieldDraft>;
type Errors = Record<string, string>;

interface CollectPatchResult {
  patch: ContactFieldValues;
  errors: Errors;
}

/** The keys whose draft differs from the saved value, coerced, or the errors. */
function collectPatch(
  fields: ContactFieldDefinition[],
  drafts: Drafts,
  saved: ContactFieldValues
): CollectPatchResult {
  const patch: ContactFieldValues = {};
  const errors: Errors = {};
  for (const f of fields) {
    if (!(f.key in drafts)) continue;
    const r = coerceFieldDraft(f, drafts[f.key]);
    if (!r.ok) errors[f.key] = r.reason;
    else if (!sameFieldValue(r.value, saved[f.key])) patch[f.key] = r.value;
  }
  return { patch, errors };
}

export interface ContactFieldsPanelProps {
  profileId: string;
  initialValues: ContactFieldValues | undefined;
}

/**
 * The "Fields" section of a contact: every defined field, read-only for
 * viewers and editable inline for owners and admins. Saving writes only the
 * changed keys, shows the new values at once (table included) and puts the
 * old ones back if the server refuses, with its per-field reasons inline.
 * Hidden when the org has no fields or the backend has no such feature.
 * Mount with `key={profileId}` so switching contacts starts clean.
 */
export function ContactFieldsPanel({
  profileId,
  initialValues,
}: ContactFieldsPanelProps) {
  const { fields, supported } = useContactFields();
  const canEdit = useCanEditContactFields();
  const save = useSaveProfileFields(profileId);
  const [saved, setSaved] = useState<ContactFieldValues>(initialValues ?? {});
  const [drafts, setDrafts] = useState<Drafts>({});
  const [errors, setErrors] = useState<Errors>({});

  if (!supported || fields.length === 0) return null;

  const pendingEdit = collectPatch(fields, drafts, saved);
  // Unsaved when a draft changes a value or cannot be saved as typed. While
  // saving, the optimistic `saved` already matches, so keep the bar shown.
  const dirty =
    save.isPending ||
    Object.keys(pendingEdit.patch).length > 0 ||
    Object.keys(pendingEdit.errors).length > 0;

  const edit = (key: string, next: FieldDraft) => {
    setDrafts((d) => ({ ...d, [key]: next }));
    setErrors(({ [key]: _cleared, ...rest }) => rest);
  };

  const submit = () => {
    const { patch: toSend, errors: local } = pendingEdit;
    if (Object.keys(local).length > 0) return setErrors(local);
    if (Object.keys(toSend).length === 0) return setDrafts({});
    const previous = saved;
    setSaved({ ...saved, ...toSend });
    save.mutate(toSend, {
      onSuccess: (res) => {
        setSaved(res.fields);
        setDrafts({});
        setErrors({});
        toast.success("Fields saved.");
      },
      onError: (e) => {
        setSaved(previous);
        const info = e instanceof ContactFieldsError ? e.info : null;
        if (info?.code === "FIELD_VALUE_INVALID" && info.errors.length > 0) {
          setErrors(
            Object.fromEntries(info.errors.map((x) => [x.key, x.reason]))
          );
        }
        toast.error(
          info ? contactFieldErrorMessage(info) : "Fields were not saved."
        );
      },
    });
  };

  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Fields
      </p>
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        {fields.map((f) => {
          const inputId = `contact-field-${f.key}`;
          const error = errors[f.key];
          return canEdit ? (
            <div key={f.id} className="space-y-1.5">
              <Label htmlFor={inputId} title={f.description ?? undefined}>
                {f.label}
              </Label>
              <ContactFieldValueInput
                id={inputId}
                field={f}
                draft={
                  f.key in drafts
                    ? drafts[f.key]
                    : draftFromValue(f.type, saved[f.key])
                }
                onChange={(next) => edit(f.key, next)}
                disabled={save.isPending}
                invalid={Boolean(error)}
                describedBy={error ? `${inputId}-error` : undefined}
              />
              {error ? (
                <p id={`${inputId}-error`} className="text-xs text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
          ) : (
            <div
              key={f.id}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span
                className="text-muted-foreground"
                title={f.description ?? undefined}
              >
                {f.label}
              </span>
              <ContactFieldValueText type={f.type} value={saved[f.key]} />
            </div>
          );
        })}
        {canEdit && dirty ? (
          <div className="flex justify-end gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              disabled={save.isPending}
              onClick={() => {
                setDrafts({});
                setErrors({});
              }}
            >
              Discard
            </Button>
            <Button size="sm" disabled={save.isPending} onClick={submit}>
              {save.isPending ? "Saving…" : "Save fields"}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
