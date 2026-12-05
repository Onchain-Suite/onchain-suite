"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import { ContactFieldValueInput } from "./contact-field-value-input";
import { ContactFieldsError } from "@/audience/contact-fields.service";
import type {
  ContactFieldDefinition,
  ContactFieldType,
} from "@/audience/contracts";
import { useContactFieldMutations } from "@/audience/hooks/use-contact-fields";
import { contactFieldErrorMessage } from "@/audience/utils/contact-field-errors";
import {
  coerceFieldDraft,
  draftFromValue,
  FIELD_TYPE_LABEL,
  type FieldDraft,
  isValidFieldKey,
  parseFieldOptions,
  sameFieldValue,
  suggestFieldKey,
} from "@/audience/utils/contact-fields";

const TYPES = Object.keys(FIELD_TYPE_LABEL) as ContactFieldType[];
const KEY_CODES = new Set([
  "FIELD_KEY_RESERVED",
  "FIELD_KEY_INVALID",
  "FIELD_KEY_EXISTS",
]);

interface FieldFormProps {
  field: ContactFieldDefinition | null;
  onDone: () => void;
}

function FieldForm({ field, onDone }: FieldFormProps) {
  const { create, update } = useContactFieldMutations();
  const editing = field !== null;
  const [label, setLabel] = useState(field?.label ?? "");
  const [key, setKey] = useState(field?.key ?? "");
  // Until the key is edited by hand it follows the label.
  const [keyTouched, setKeyTouched] = useState(editing);
  const [type, setType] = useState<ContactFieldType>(field?.type ?? "text");
  const [optionsText, setOptionsText] = useState(
    field?.options.join(", ") ?? ""
  );
  const [defaultDraft, setDefaultDraft] = useState<FieldDraft>(
    draftFromValue(field?.type ?? "text", field?.defaultValue)
  );
  const [description, setDescription] = useState(field?.description ?? "");
  const [showInTable, setShowInTable] = useState(field?.showInTable ?? true);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const options = parseFieldOptions(optionsText);
  const pending = create.isPending || update.isPending;

  const changeType = (next: ContactFieldType) => {
    setType(next);
    // A default typed for the old type rarely fits the new one.
    setDefaultDraft(next === "boolean" ? null : "");
  };

  const submit = async () => {
    setKeyError(null);
    setFormError(null);
    const trimmedLabel = label.trim();
    if (!trimmedLabel) return setFormError("Give the field a label.");
    if (!editing && !isValidFieldKey(key))
      return setKeyError(
        "Start with a lowercase letter; use lowercase letters, numbers and underscores."
      );
    if (type === "enum" && options.length === 0)
      return setFormError("Add at least one option for a choice field.");
    const coerced = coerceFieldDraft({ type, options }, defaultDraft);
    if (!coerced.ok) return setFormError(`Default value: ${coerced.reason}`);
    const desc = description.trim() || null;

    try {
      if (!field) {
        await create.mutateAsync({
          key,
          label: trimmedLabel,
          type,
          ...(type === "enum" ? { options } : {}),
          defaultValue: coerced.value,
          description: desc,
          showInTable,
        });
        toast.success(`Added "${trimmedLabel}".`);
      } else {
        const typeChanged = type !== field.type;
        const optionsChanged =
          type === "enum" && options.join("\n") !== field.options.join("\n");
        await update.mutateAsync({
          id: field.id,
          input: {
            ...(trimmedLabel !== field.label ? { label: trimmedLabel } : {}),
            ...(typeChanged ? { type } : {}),
            ...(optionsChanged || (typeChanged && type === "enum")
              ? { options }
              : {}),
            ...(typeChanged ||
            !sameFieldValue(coerced.value, field.defaultValue)
              ? { defaultValue: coerced.value }
              : {}),
            ...(desc !== field.description ? { description: desc } : {}),
            ...(showInTable !== field.showInTable ? { showInTable } : {}),
          },
        });
        toast.success(`Saved "${trimmedLabel}".`);
      }
      onDone();
    } catch (e) {
      const info = e instanceof ContactFieldsError ? e.info : null;
      const message = info
        ? contactFieldErrorMessage(info)
        : "Something went wrong. Try again.";
      if (info?.code && KEY_CODES.has(info.code)) setKeyError(message);
      else setFormError(message);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit().catch(() => undefined);
      }}
      className="space-y-4"
    >
      <div className="space-y-1.5">
        <Label htmlFor="cf-label">Label</Label>
        <Input
          id="cf-label"
          autoFocus
          value={label}
          maxLength={120}
          placeholder="e.g. Passport status"
          onChange={(e) => {
            setLabel(e.target.value);
            if (!keyTouched) setKey(suggestFieldKey(e.target.value));
          }}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cf-key">Key</Label>
        <Input
          id="cf-key"
          value={key}
          disabled={editing}
          maxLength={64}
          className="font-mono"
          placeholder="passport_status"
          aria-invalid={keyError ? true : undefined}
          aria-describedby="cf-key-help"
          onChange={(e) => {
            setKeyTouched(true);
            setKey(e.target.value);
          }}
        />
        <p
          id="cf-key-help"
          className={
            keyError
              ? "text-xs text-destructive"
              : "text-xs text-muted-foreground"
          }
        >
          {keyError ??
            (editing
              ? "The key can't change after the field is created."
              : "Used in the API, imports and merge tags. It can't change later.")}
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cf-type">Type</Label>
        <Select
          value={type}
          onValueChange={(v) => changeType(v as ContactFieldType)}
        >
          <SelectTrigger id="cf-type" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {FIELD_TYPE_LABEL[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {editing && type !== field.type ? (
          <p className="text-xs text-muted-foreground">
            Existing values are converted to the new type. If any can&apos;t be,
            nothing changes and you&apos;ll see how many contacts are affected.
          </p>
        ) : null}
      </div>

      {type === "enum" ? (
        <div className="space-y-1.5">
          <Label htmlFor="cf-options">Options</Label>
          <Textarea
            id="cf-options"
            rows={2}
            value={optionsText}
            placeholder="pending, issued, expired"
            onChange={(e) => setOptionsText(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Separate options with commas or new lines.
          </p>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="cf-default">Default value</Label>
        <ContactFieldValueInput
          id="cf-default"
          field={{ type, options, label: "Default value" }}
          draft={defaultDraft}
          onChange={setDefaultDraft}
        />
        <p className="text-xs text-muted-foreground">
          Shown for contacts that have no value of their own. Optional.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cf-description">Description</Label>
        <Textarea
          id="cf-description"
          rows={2}
          maxLength={500}
          value={description}
          placeholder="What this field holds (optional)"
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-2.5">
        <Label htmlFor="cf-show" className="font-normal">
          Show as a column in the contacts table
        </Label>
        <Switch
          id="cf-show"
          checked={showInTable}
          onCheckedChange={setShowInTable}
        />
      </div>

      {formError ? (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      ) : null}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onDone}
          disabled={pending}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : editing ? "Save field" : "Add field"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export interface ContactFieldDialogProps {
  open: boolean;
  field: ContactFieldDefinition | null;
  onOpenChange: (open: boolean) => void;
}

/** Create (no `field`) or edit one contact field definition. */
export function ContactFieldDialog({
  open,
  field,
  onOpenChange,
}: ContactFieldDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{field ? "Edit field" : "Add field"}</DialogTitle>
          <DialogDescription>
            A typed value every contact can carry, like points or a status.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <FieldForm
            key={field?.id ?? "new"}
            field={field}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
