import { memo } from "react";

import { ContractFeeRate } from "./contract-fee-rate";
import { ContractRowButtons } from "./contract-row-buttons";
import { InterfaceSubmittedBadge } from "@/automation/client";
import { ROSTER_ROW_CLASS } from "@/settings/constants/account-roster";
import type { ContractRowActions } from "@/settings/hooks/use-contract-row-actions";
import type { ContractAbiTarget } from "@/settings/types/contract-abi";
import type { ProjectSettingsAddressRow } from "@/settings/types/project-settings";

interface ContractRowProps {
  contract: ProjectSettingsAddressRow;
  chainLabel: string;
  /** Event count of the submitted ABI; undefined when none is submitted. */
  abiEventCount: number | undefined;
  actions: ContractRowActions;
  onOpenAbi: (target: ContractAbiTarget) => void;
}

export const ContractRow = memo(function ContractRow({
  contract,
  chainLabel,
  abiEventCount,
  actions,
  onOpenAbi,
}: ContractRowProps) {
  const rowId = `${contract.chain}-${contract.address}`;
  return (
    <li className={ROSTER_ROW_CLASS}>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {contract.chain ? (
            <span className="rounded-full border border-border/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {chainLabel}
            </span>
          ) : null}
          {contract.label ? (
            <span className="truncate text-sm font-medium text-foreground">
              {contract.label}
            </span>
          ) : null}
          {abiEventCount !== undefined ? (
            <InterfaceSubmittedBadge eventCount={abiEventCount} />
          ) : null}
        </div>
        <code className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">
          {contract.address}
        </code>
        <ContractFeeRate
          rowId={rowId}
          feeBps={contract.feeBps}
          saving={actions.feeSaving}
          onSave={(feeBps) =>
            actions.saveFee({
              chain: contract.chain,
              address: contract.address,
              feeBps,
            })
          }
        />
      </div>
      <ContractRowButtons
        contract={contract}
        abiSubmitted={abiEventCount !== undefined}
        actions={actions}
        onOpenAbi={onOpenAbi}
      />
    </li>
  );
});
