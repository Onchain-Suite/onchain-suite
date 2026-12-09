"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";

import { ContractDetailsPanel } from "./contract-details-panel";
import { ContractIndexStatus } from "./contract-index-status";
import { ContractTargetFields } from "./contract-target-fields";
import { EventChecklist } from "./event-checklist";
import { FormSection } from "./form-section";
import { IndexOptionsFields } from "./index-options-fields";
import { PasteAbiField } from "./paste-abi-field";
import type { AddContractState } from "@/audience/hooks/use-add-contract";
import { createErrorMessage } from "@/audience/utils/contract-index";

export interface AddContractFormProps {
  orgId: string | null;
  state: AddContractState;
  onClose: () => void;
}

/**
 * One contract, end to end: find it (chain + address, looked up as you type),
 * choose its events, choose where indexing starts, then watch it run.
 */
export function AddContractForm({
  orgId,
  state: s,
  onClose,
}: AddContractFormProps) {
  if (s.created) {
    return (
      <>
        <ContractIndexStatus orgId={orgId} created={s.created} />
        <DialogFooter>
          <Button variant="outline" onClick={s.reset}>
            Add another
          </Button>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </>
    );
  }

  const hasEvents = s.events.length > 0;

  return (
    <>
      <div className="flex flex-col gap-6">
        <FormSection
          step={1}
          title="Contract"
          description="We read the ABI from Sourcify and the block explorer, and follow proxies to their implementation."
        >
          <div className="flex flex-col gap-3">
            {s.chainsError ? (
              <Alert variant="destructive">
                <Icon icon={Alert02Icon} />
                <AlertTitle>Chains did not load</AlertTitle>
                <AlertDescription>{s.chainsError}</AlertDescription>
              </Alert>
            ) : null}
            <ContractTargetFields
              chains={s.chains}
              chainsLoading={s.chainsLoading}
              chain={s.chain}
              onChainChange={s.setChain}
              address={s.addressInput}
              onAddressChange={s.setAddressInput}
              check={s.addressCheck}
            />
            <ContractDetailsPanel
              looking={s.looking}
              detail={s.detail}
              problem={s.problem}
              onRetry={() => {
                s.retryLookup().catch(() => undefined);
              }}
              pasteFallback={
                <PasteAbiField
                  value={s.pastedText}
                  onChange={s.setPastedText}
                  check={s.pasteCheck}
                  onRead={s.readPasted}
                  reading={s.parsing}
                  error={s.parseError}
                  found={s.pastedEvents ? s.pastedEvents.length : null}
                />
              }
            />
          </div>
        </FormSection>

        {hasEvents ? (
          <FormSection
            step={2}
            title="Events"
            description="Each chosen event becomes activity on the wallet that triggered it."
          >
            <EventChecklist
              events={s.events}
              selected={s.selectedTopics}
              onToggle={s.toggleEvent}
              onAll={s.setAllEvents}
            />
          </FormSection>
        ) : null}

        {hasEvents ? (
          <FormSection step={3} title="Start and label">
            <IndexOptionsFields
              startMode={s.startMode}
              onStartModeChange={s.setStartMode}
              startBlock={s.startBlock}
              onStartBlockChange={s.setStartBlock}
              startBlockValid={s.startBlockValid}
              deployBlock={s.detail?.deployment?.blockNumber ?? null}
              label={s.label}
              onLabelChange={s.setLabel}
              labelPlaceholder={s.detail?.name ?? "e.g. Staking pool"}
            />
          </FormSection>
        ) : null}

        {s.submitError ? (
          <Alert variant="destructive">
            <Icon icon={Alert02Icon} />
            <AlertTitle>Indexing did not start</AlertTitle>
            <AlertDescription>
              {createErrorMessage(s.submitError)}
            </AlertDescription>
          </Alert>
        ) : null}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={s.submit} disabled={!s.canSubmit}>
          {s.submitting
            ? "Starting…"
            : s.selectedTopics.length > 0
              ? `Index ${s.selectedTopics.length} event${s.selectedTopics.length === 1 ? "" : "s"}`
              : "Index events"}
        </Button>
      </DialogFooter>
    </>
  );
}
