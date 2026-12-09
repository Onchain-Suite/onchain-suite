"use client";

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

import { SecretReveal } from "../secret-reveal";
import type { WebhookEndpoint } from "@/integrations/contracts";
import { useRollWebhookSecret } from "@/integrations/hooks/use-webhook-deliveries";

export interface RollSecretDialogProps {
  hook: WebhookEndpoint;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Replace an endpoint's signing secret. Asks first (deliveries switch to the
 * new secret at once, so the receiver must follow), then shows the new
 * `whsec_…` this one time. Closing waits for the roll: closing under it would
 * throw the only copy of the secret away.
 */
export function RollSecretDialog({
  hook,
  open,
  onOpenChange,
}: RollSecretDialogProps) {
  const roll = useRollWebhookSecret(hook.id);
  const [secret, setSecret] = useState<string | null>(null);

  const close = () => {
    if (roll.isPending) return;
    setSecret(null);
    roll.reset();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
    >
      <DialogContent className="sm:max-w-lg">
        {secret ? (
          <>
            <DialogHeader>
              <DialogTitle>Copy the new signing secret</DialogTitle>
              <DialogDescription>
                Deliveries are signed with it from now on. This is the only time
                it is shown in full.
              </DialogDescription>
            </DialogHeader>
            <SecretReveal
              value={secret}
              helper="Put it in your receiver now: signatures made with the old secret stop arriving."
            />
            <DialogFooter>
              <Button onClick={close}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Roll the signing secret?</DialogTitle>
              <DialogDescription>
                A new secret replaces {hook.secretHint ?? "the current one"} at
                once. Every delivery after this, retries included, is signed
                with the new one, so update your receiver straight away.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={close}
                disabled={roll.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={roll.isPending}
                onClick={() =>
                  roll.mutate(undefined, {
                    onSuccess: (res) => setSecret(res.secret || null),
                  })
                }
              >
                {roll.isPending ? "Rolling…" : "Roll secret"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
