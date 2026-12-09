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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import type { ChainTrigger } from "@/transactional/contracts";
import { useTriggerActions } from "@/transactional/hooks/use-triggers";
import {
  isAmount,
  isWallet,
  triggerCondition,
} from "@/transactional/utils/triggers";

export interface SimulateTriggerDialogProps {
  trigger: ChainTrigger | null;
  onClose: () => void;
  /** Called once the test emails are written, e.g. to switch to Test. */
  onDone: () => void;
}

/**
 * Act the event out for one wallet. The backend writes the emails as test
 * sends: every check runs, nothing is delivered, and they show in the
 * message log in Test.
 */
export function SimulateTriggerDialog({
  trigger,
  onClose,
  onDone,
}: SimulateTriggerDialogProps) {
  const { simulate } = useTriggerActions();
  const [wallet, setWallet] = useState("");
  const [amount, setAmount] = useState("");
  const [final, setFinal] = useState(true);

  const amountOk = !amount.trim() || isAmount(amount);
  const ready = isWallet(wallet) && amountOk;

  const close = () => {
    if (simulate.isPending) return;
    setWallet("");
    setAmount("");
    setFinal(true);
    onClose();
  };

  return (
    <Dialog open={trigger !== null} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Simulate an event</DialogTitle>
          <DialogDescription>
            {trigger
              ? `${triggerCondition(trigger)}, on ${trigger.contract_name}. `
              : ""}
            The email is written as a test send: it runs every check and reaches
            nobody.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sim-wallet">Wallet</Label>
            <Input
              id="sim-wallet"
              className="font-mono"
              placeholder="0x…"
              value={wallet}
              aria-invalid={Boolean(wallet) && !isWallet(wallet)}
              onChange={(e) => setWallet(e.target.value)}
            />
            <p className="text-[12px] text-ink-tertiary">
              A wallet with no shared email shows as &ldquo;no email&rdquo; in
              the log, as it would for real.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sim-amount">Amount</Label>
            <Input
              id="sim-amount"
              inputMode="decimal"
              placeholder={trigger?.min_amount ?? "Optional"}
              value={amount}
              aria-invalid={!amountOk}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>
              Reached finality
              <span className="block text-[12px] text-ink-tertiary">
                Off leaves the email waiting, so you can cancel it from the log.
              </span>
            </span>
            <Switch checked={final} onCheckedChange={setFinal} />
          </label>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={simulate.isPending}
            onClick={close}
          >
            Cancel
          </Button>
          <Button
            disabled={!trigger || !ready || simulate.isPending}
            onClick={() =>
              trigger &&
              simulate.mutate(
                {
                  trigger,
                  input: {
                    wallet: wallet.trim(),
                    final,
                    ...(amount.trim() ? { amount: amount.trim() } : {}),
                  },
                },
                {
                  onSuccess: () => {
                    close();
                    onDone();
                  },
                }
              )
            }
          >
            {simulate.isPending ? "Simulating…" : "Simulate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
