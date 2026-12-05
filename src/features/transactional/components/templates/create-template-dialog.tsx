"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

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

import { useTemplateActions } from "@/transactional/hooks/use-templates";
import { TRANSACTIONAL_ROUTES } from "@/transactional/utils/routes";
import { isValidAlias, suggestAlias } from "@/transactional/utils/templates";

/** What a new template starts with, so the editor opens on something that renders. */
const STARTER_HTML = `<p>Hi {{ name }},</p>\n<p>Thanks for signing up.</p>`;
const STARTER_TEXT = `Hi {{ name }},\n\nThanks for signing up.`;

export interface CreateTemplateDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Name, alias and subject, then straight into the editor. The alias follows
 * the name until it is typed in by hand.
 */
export function CreateTemplateDialog({
  open,
  onClose,
}: CreateTemplateDialogProps) {
  const router = useRouter();
  const { create } = useTemplateActions();
  const [name, setName] = useState("");
  const [alias, setAlias] = useState("");
  const [aliasTouched, setAliasTouched] = useState(false);
  const [subject, setSubject] = useState("");

  const effectiveAlias = aliasTouched ? alias : suggestAlias(name);
  const aliasError =
    effectiveAlias && !isValidAlias(effectiveAlias)
      ? "Use 1-64 lowercase letters, digits, hyphens or underscores."
      : null;
  const canSubmit =
    name.trim().length > 0 &&
    subject.trim().length > 0 &&
    !aliasError &&
    !create.isPending;

  const reset = () => {
    setName("");
    setAlias("");
    setAliasTouched(false);
    setSubject("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    create.mutate(
      {
        name: name.trim(),
        ...(effectiveAlias ? { alias: effectiveAlias } : {}),
        subject: subject.trim(),
        html: STARTER_HTML,
        text: STARTER_TEXT,
        variables: [{ name: "name", required: false, default: "there" }],
      },
      {
        onSuccess: (t) => {
          reset();
          onClose();
          router.push(TRANSACTIONAL_ROUTES.TEMPLATE(t.alias ?? t.id));
        },
      }
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>New template</DialogTitle>
            <DialogDescription>
              Starts as a draft. Nothing sends with it until you publish a
              version.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tpl-name">Name</Label>
            <Input
              id="tpl-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Welcome email"
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tpl-alias">Alias</Label>
            <Input
              id="tpl-alias"
              className="font-mono"
              value={effectiveAlias}
              onChange={(e) => {
                setAliasTouched(true);
                setAlias(e.target.value);
              }}
              placeholder="welcome"
              aria-invalid={Boolean(aliasError)}
            />
            <p
              className={
                aliasError
                  ? "text-[12px] text-error"
                  : "text-[12px] text-ink-tertiary"
              }
            >
              {aliasError ??
                'Send by this instead of the id: template: { id: "welcome" }.'}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tpl-subject">Subject</Label>
            <Input
              id="tpl-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Welcome to {{ brand }}"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={create.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              {create.isPending ? "Creating…" : "Create and edit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
