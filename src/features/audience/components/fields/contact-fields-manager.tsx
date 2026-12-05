"use client";

import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  Delete02Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons";
import { useState } from "react";
import { toast } from "sonner";

import { Icon } from "@/components/common";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

import { ContactFieldDialog } from "./contact-field-dialog";
import { ContactFieldValueText } from "./contact-field-value";
import { ContactFieldsError } from "@/audience/contact-fields.service";
import type { ContactFieldDefinition } from "@/audience/contracts";
import {
  useCanEditContactFields,
  useContactFieldMutations,
  useContactFields,
} from "@/audience/hooks/use-contact-fields";
import { contactFieldErrorMessage } from "@/audience/utils/contact-field-errors";
import { FIELD_TYPE_LABEL } from "@/audience/utils/contact-fields";

const errorText = (e: unknown) =>
  e instanceof ContactFieldsError
    ? contactFieldErrorMessage(e.info)
    : "Something went wrong. Try again.";

interface IconButtonProps {
  label: string;
  icon: typeof Add01Icon;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
}

function IconButton({
  label,
  icon,
  onClick,
  disabled,
  destructive,
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={
        destructive
          ? "rounded-md p-1.5 text-destructive hover:bg-destructive/10 disabled:opacity-40"
          : "rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
      }
    >
      <Icon icon={icon} className="size-4" />
    </button>
  );
}

interface FieldRowProps {
  field: ContactFieldDefinition;
  index: number;
  total: number;
  canEdit: boolean;
  busy: boolean;
  onMove: (from: number, to: number) => void;
  onEdit: (field: ContactFieldDefinition) => void;
  onDelete: (field: ContactFieldDefinition) => void;
}

function FieldRow({
  field,
  index,
  total,
  canEdit,
  busy,
  onMove,
  onEdit,
  onDelete,
}: FieldRowProps) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 py-3">
      <div className="min-w-0 space-y-1 text-sm">
        <p className="font-medium text-foreground">
          {field.label}{" "}
          <span className="font-mono text-xs font-normal text-muted-foreground">
            {field.key}
          </span>
        </p>
        <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
          <span>{FIELD_TYPE_LABEL[field.type]}</span>
          {field.type === "enum" && field.options.length > 0 ? (
            <span>· {field.options.join(", ")}</span>
          ) : null}
          {field.defaultValue !== null ? (
            <span className="inline-flex items-center gap-1">
              · Default{" "}
              <ContactFieldValueText
                type={field.type}
                value={field.defaultValue}
              />
            </span>
          ) : null}
          <span>
            · {field.showInTable ? "Shown in table" : "Hidden from table"}
          </span>
        </p>
        {field.description ? (
          <p className="text-xs text-muted-foreground">{field.description}</p>
        ) : null}
      </div>
      {canEdit ? (
        <div className="flex shrink-0 items-center gap-0.5">
          <IconButton
            label={`Move ${field.label} up`}
            icon={ArrowUp01Icon}
            disabled={busy || index === 0}
            onClick={() => onMove(index, index - 1)}
          />
          <IconButton
            label={`Move ${field.label} down`}
            icon={ArrowDown01Icon}
            disabled={busy || index === total - 1}
            onClick={() => onMove(index, index + 1)}
          />
          <IconButton
            label={`Edit ${field.label}`}
            icon={PencilEdit02Icon}
            onClick={() => onEdit(field)}
          />
          <IconButton
            label={`Delete ${field.label}`}
            icon={Delete02Icon}
            destructive
            onClick={() => onDelete(field)}
          />
        </div>
      ) : null}
    </li>
  );
}

/**
 * Settings → Contact fields: the org's own typed fields, in the order they
 * appear as table columns and on each contact. Everyone can read; owners
 * and admins get the controls. Renders nothing on a backend without the
 * feature (404), so the tab hides rather than errors.
 */
export function ContactFieldsManager() {
  const { query, fields, unsupported } = useContactFields();
  const canEdit = useCanEditContactFields();
  const { remove, reorder } = useContactFieldMutations();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ContactFieldDefinition | null>(null);
  const [deleting, setDeleting] = useState<ContactFieldDefinition | null>(null);

  if (unsupported) return null;

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (field: ContactFieldDefinition) => {
    setEditing(field);
    setDialogOpen(true);
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= fields.length) return;
    const ids = fields.map((f) => f.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    reorder.mutate(ids, { onError: (e) => toast.error(errorText(e)) });
  };
  const confirmDelete = () => {
    if (!deleting) return;
    const target = deleting;
    remove.mutate(target.id, {
      onSuccess: () => {
        toast.success(`Deleted "${target.label}".`);
        setDeleting(null);
      },
      onError: (e) => toast.error(errorText(e)),
    });
  };

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Contact fields
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your own typed data on every contact, such as points or a status.
            Fields can show as columns in the contacts table and are editable on
            each contact.
          </p>
        </div>
        {canEdit && fields.length > 0 ? (
          <Button size="sm" onClick={openCreate}>
            <Icon icon={Add01Icon} className="mr-1.5 size-4" />
            Add field
          </Button>
        ) : null}
      </div>

      {query.isLoading ? (
        <div className="h-20 animate-pulse rounded-xl bg-muted/60" />
      ) : query.isError ? (
        <button
          type="button"
          className="text-sm text-link hover:underline"
          onClick={() => query.refetch()}
        >
          Couldn&apos;t load contact fields. Retry
        </button>
      ) : fields.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed border-border p-6 text-center">
          <p className="text-sm text-muted-foreground">
            No contact fields yet.
            {canEdit ? "" : " An owner or admin can add them."}
          </p>
          {canEdit ? (
            <Button size="sm" onClick={openCreate}>
              <Icon icon={Add01Icon} className="mr-1.5 size-4" />
              Add field
            </Button>
          ) : null}
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {fields.map((field, index) => (
            <FieldRow
              key={field.id}
              field={field}
              index={index}
              total={fields.length}
              canEdit={canEdit}
              busy={reorder.isPending}
              onMove={move}
              onEdit={openEdit}
              onDelete={setDeleting}
            />
          ))}
        </ul>
      )}

      <ContactFieldDialog
        open={dialogOpen}
        field={editing}
        onOpenChange={setDialogOpen}
      />

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open && !remove.isPending) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete &quot;{deleting?.label}&quot;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The field disappears from the contacts table and from every
              contact. Values already saved under{" "}
              <span className="font-mono">{deleting?.key}</span> stay on the
              contacts; they are not erased.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {remove.isPending ? "Deleting…" : "Delete field"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
