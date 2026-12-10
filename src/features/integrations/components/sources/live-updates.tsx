"use client";

import type { FormEvent } from "react";
import { useId, useState } from "react";
import { toast } from "sonner";

import { CopyButton } from "@/components/common/copy-button";
import { NumberedStep } from "@/components/common/numbered-steps";
import { FramePanel } from "@/components/reui/frame";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useIdentityWebhook } from "@/integrations/hooks/use-identity-webhook";
import type {
  ConnectorDef,
  IdentityWebhookVendor,
} from "@/integrations/types/connectors";
import { identityWebhookStatus } from "@/integrations/utils/identity-webhooks";

export interface LiveUpdatesProps {
  def: ConnectorDef;
  vendor: IdentityWebhookVendor;
}

/**
 * A connected identity provider's webhook, so new sign-ins arrive as they
 * happen instead of at the next sync: copy our URL, subscribe the provider's
 * events to it, paste its signing secret. Renders nothing while loading or
 * when the server has no webhook route for this connector yet.
 */
export function LiveUpdates({ def, vendor }: LiveUpdatesProps) {
  const { webhook, save, remove } = useIdentityWebhook(def.id, true);
  const secretId = useId();
  const [secret, setSecret] = useState("");
  const [replacing, setReplacing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (!webhook) return null;

  const status = identityWebhookStatus(webhook);
  const editing = !webhook.secretSet || replacing;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = secret.trim();
    if (!value) return;
    save.mutate(value, {
      onSuccess: () => {
        setSecret("");
        setReplacing(false);
        toast.success(`${def.label} live updates saved`);
      },
    });
  };

  return (
    <FramePanel>
      <section aria-label="Live updates" className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium text-foreground">
            Live updates
          </span>
          <p className="text-xs text-muted-foreground">
            New sign-ins arrive within seconds instead of at the next sync.
          </p>
        </div>

        <ol className="flex flex-col gap-3">
          <NumberedStep n={1}>
            <p>Copy this URL.</p>
            <div className="mt-1.5 flex items-center gap-1.5">
              <code className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1 text-xs text-foreground">
                {webhook.url}
              </code>
              <CopyButton value={webhook.url} label="Copy webhook URL" />
            </div>
          </NumberedStep>

          <NumberedStep n={2}>
            <p>
              In {vendor.where}, add a webhook with that URL and these events:
            </p>
            {webhook.events.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {webhook.events.map((event) => (
                  <code
                    key={event}
                    className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground"
                  >
                    {event}
                  </code>
                ))}
              </div>
            ) : null}
          </NumberedStep>

          <NumberedStep n={3}>
            {editing ? (
              <form onSubmit={submit} className="flex flex-col gap-1.5">
                <Label htmlFor={secretId} className="text-sm font-normal">
                  Paste the signing secret {def.label} shows for it.
                </Label>
                <div className="flex flex-wrap gap-2">
                  <Input
                    id={secretId}
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={
                      vendor.secretPrefix
                        ? `${vendor.secretPrefix}…`
                        : undefined
                    }
                    value={secret}
                    onChange={(e) => setSecret(e.target.value)}
                    className="min-w-0 flex-1"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={save.isPending || !secret.trim()}
                  >
                    {save.isPending ? "Saving…" : "Save"}
                  </Button>
                  {replacing ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setReplacing(false)}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>
                {save.error ? (
                  <p className="text-xs text-destructive">
                    {save.error.message}
                  </p>
                ) : null}
              </form>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <p className="flex-1">Signing secret saved.</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setReplacing(true)}
                >
                  Replace
                </Button>
              </div>
            )}
          </NumberedStep>
        </ol>

        {status ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex-1 text-xs text-muted-foreground">
              {status}
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground"
              onClick={() => setConfirming(true)}
            >
              Remove
            </Button>
          </div>
        ) : null}
      </section>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove {def.label} live updates?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The signing secret is deleted and events {def.label} sends are no
              longer accepted. New sign-ins still arrive with the next sync.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                remove.mutate(undefined, {
                  onSuccess: () =>
                    toast.success(`${def.label} live updates removed`),
                  onError: (e) => toast.error(e.message),
                })
              }
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </FramePanel>
  );
}
