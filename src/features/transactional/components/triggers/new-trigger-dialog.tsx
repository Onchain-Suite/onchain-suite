"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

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

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { projectSettingsQueries } from "@/settings";
import type { TemplateSummary } from "@/transactional/contracts";
import { useTriggerActions } from "@/transactional/hooks/use-triggers";
import {
  contractId,
  contractName,
  isAmount,
} from "@/transactional/utils/triggers";

const SELECT =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm";

export interface NewTriggerDialogProps {
  open: boolean;
  /** Published templates only: an unpublished one cannot be triggered. */
  templates: TemplateSummary[];
  onClose: () => void;
}

/** Template, contract, event and an optional amount floor (draft T7). */
export function NewTriggerDialog({
  open,
  templates,
  onClose,
}: NewTriggerDialogProps) {
  const { organizationId } = useAccountOrg();
  const settings = useQuery({
    ...projectSettingsQueries.detail(organizationId),
    enabled: open && Boolean(organizationId),
  });
  const contracts = useMemo(
    () => (settings.data?.contractAddresses ?? []).filter((c) => c.address),
    [settings.data]
  );
  const { create } = useTriggerActions();
  const [templateId, setTemplateId] = useState("");
  const [contract, setContract] = useState("");
  const [event, setEvent] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [token, setToken] = useState("");

  const amountOk = !minAmount.trim() || isAmount(minAmount);
  const ready =
    templateId &&
    contract &&
    /^[A-Za-z_][A-Za-z0-9_]*$/.test(event.trim()) &&
    amountOk;

  const close = () => {
    if (create.isPending) return;
    setTemplateId("");
    setContract("");
    setEvent("");
    setMinAmount("");
    setToken("");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New chain trigger</DialogTitle>
          <DialogDescription>
            Send a published template when one of your indexed contracts emits
            an event for a wallet. It sends after finality, once per event, to
            the email the wallet&apos;s owner shared with you.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="trg-template">Template</Label>
            <select
              id="trg-template"
              className={SELECT}
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
            >
              <option value="">Choose a published template</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="trg-contract">Contract</Label>
            <select
              id="trg-contract"
              className={SELECT}
              value={contract}
              onChange={(e) => setContract(e.target.value)}
            >
              <option value="">
                {contracts.length
                  ? "Choose an indexed contract"
                  : "No indexed contracts yet"}
              </option>
              {contracts.map((c) => (
                <option key={contractId(c)} value={contractId(c)}>
                  {contractName(c)}
                </option>
              ))}
            </select>
            {settings.isSuccess && !contracts.length ? (
              <p className="text-[12px] text-ink-tertiary">
                Add your contracts in Integrations, Events first.
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="trg-event">Event</Label>
            <Input
              id="trg-event"
              className="font-mono"
              placeholder="Deposit"
              value={event}
              onChange={(e) => setEvent(e.target.value)}
            />
            <p className="text-[12px] text-ink-tertiary">
              The event name as it is in the contract&apos;s ABI. Its arguments
              become template variables, with chain, tx_hash, amount, token and
              wallet.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="trg-min">Minimum amount</Label>
              <Input
                id="trg-min"
                inputMode="decimal"
                placeholder="Any"
                value={minAmount}
                aria-invalid={!amountOk}
                onChange={(e) => setMinAmount(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="trg-token">Token</Label>
              <Input
                id="trg-token"
                placeholder="Any"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={create.isPending} onClick={close}>
            Cancel
          </Button>
          <Button
            disabled={!ready || create.isPending}
            onClick={() =>
              create.mutate(
                {
                  template_id: templateId,
                  contract_id: contract,
                  event: event.trim(),
                  ...(minAmount.trim() ? { min_amount: minAmount.trim() } : {}),
                  ...(token.trim() ? { token: token.trim() } : {}),
                },
                { onSuccess: close }
              )
            }
          >
            {create.isPending ? "Creating…" : "Create trigger"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
