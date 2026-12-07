"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  INTERFACE_INTRO,
  INTERFACE_PLACEHOLDER,
} from "../constants/contract-interface";
import {
  useContractInterface,
  type UseContractInterfaceParams,
} from "../hooks/use-contract-interface";

export { InterfaceSubmittedBadge } from "./interface-submitted-badge";

/**
 * Paste an ABI (EVM) or IDL (Solana) for a contract.
 *
 * An interface is a property of an ADDRESS, not of a flow. Submitting it once
 * here fixes every automation anyone builds on that contract afterwards, which
 * is also why it is stored per (chain, address) and shared across
 * organisations rather than per customer.
 *
 * These are thousand-line JSON files pasted from an explorer or `anchor idl
 * fetch`, so the editor is full-height monospace with live parsing, and the
 * top-level shape is checked before the request is ever made.
 */
export interface ContractInterfaceDialogProps extends UseContractInterfaceParams {
  open: boolean;
  label?: string;
}

export function ContractInterfaceDialog({
  open,
  label,
  ...params
}: ContractInterfaceDialogProps) {
  const { address, onOpenChange } = params;
  const { text, setText, family, check, format, save, saving } =
    useContractInterface(params);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            Submit {family === "solana" ? "IDL" : "ABI"}
          </DialogTitle>
          <DialogDescription>
            {label ? `${label} · ` : ""}
            <span className="font-mono text-xs">{address}</span>
            <span className="mt-2 block">
              {INTERFACE_INTRO[family]} JSON or the JS/TS array straight out of
              your own code both work. Saved against this address and shared
              with everyone who watches it.
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            spellCheck={false}
            // Big on purpose: these are thousand-line files, and a small box
            // hides a truncated paste until it fails much later.
            className="h-[380px] w-full resize-y rounded-xl border border-border/70 bg-background/60 p-4 font-mono text-xs leading-relaxed text-foreground outline-none focus:border-primary/60"
            placeholder={INTERFACE_PLACEHOLDER[family]}
          />

          <div className="flex min-h-[20px] items-center justify-between gap-3">
            {check.state === "invalid" ? (
              <p className="text-xs text-error">{check.message}</p>
            ) : check.state === "valid" ? (
              <p className="text-xs text-success">
                {check.summary}
                {check.normalised ? (
                  <span className="text-muted-foreground">
                    {" "}
                    · read as a JavaScript literal, saved as JSON
                  </span>
                ) : null}
              </p>
            ) : (
              <span />
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={format}
              disabled={check.state !== "valid"}
            >
              Format
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            onClick={save}
            // Never submittable while the local check fails: the server would
            // reject it anyway, and a round trip to learn what the textarea
            // already knows is a worse experience.
            disabled={check.state !== "valid" || saving}
          >
            {saving ? "Saving…" : "Save interface"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ContractInterfaceDialog;
