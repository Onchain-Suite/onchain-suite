"use client";

import { useState } from "react";

import { Segmented } from "@/components/page/segmented";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { AddContractForm } from "./add-contract/add-contract-form";
import { BulkPasteForm } from "./add-contract/bulk-paste-form";
import { useAddContract } from "@/audience/hooks/use-add-contract";

export {
  parseContractLines,
  type ParseContractLinesResult,
} from "@/audience/utils/contract-lines";

type Mode = "single" | "bulk";

const MODES = [
  { key: "single" as const, label: "One contract" },
  { key: "bulk" as const, label: "Paste many" },
];

export interface ImportContractsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Fires after a bulk paste added at least one contract (to start a sync). */
  onImported?: () => void;
}

/**
 * Add contract. One contract: look it up on its chain, choose its events and
 * start block, and index them into wallet activity (it is also tracked for
 * holder sync). Paste many: track a list of addresses for holder sync only.
 */
export function ImportContractsDialog({
  open,
  onOpenChange,
  onImported,
}: ImportContractsDialogProps) {
  const { organizationId } = useAccountOrg();
  const orgId = organizationId ?? null;
  const [mode, setMode] = useState<Mode>("single");
  const single = useAddContract(orgId, open && mode === "single");
  const close = () => onOpenChange(false);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && single.created) single.reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Add contract</DialogTitle>
          <DialogDescription>
            Index a contract&apos;s events into wallet activity, so they can
            build segments and start Loops.
          </DialogDescription>
        </DialogHeader>

        {single.created ? null : (
          <Segmented
            className="self-start"
            label="How to add"
            options={MODES}
            value={mode}
            onChange={setMode}
          />
        )}

        {mode === "single" ? (
          <AddContractForm orgId={orgId} state={single} onClose={close} />
        ) : (
          <BulkPasteForm
            orgId={orgId}
            enabled={open}
            onClose={close}
            onImported={onImported}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
