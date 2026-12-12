import { Button } from "@/components/ui/button";

import type { ContractRowActions } from "@/settings/hooks/use-contract-row-actions";
import type { ContractAbiTarget } from "@/settings/types/contract-abi";
import type { ProjectSettingsAddressRow } from "@/settings/types/project-settings";

interface ContractRowButtonsProps {
  contract: ProjectSettingsAddressRow;
  abiSubmitted: boolean;
  actions: ContractRowActions;
  onOpenAbi: (target: ContractAbiTarget) => void;
}

export function ContractRowButtons({
  contract,
  abiSubmitted,
  actions,
  onOpenAbi,
}: ContractRowButtonsProps) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button
        variant="ghost"
        size="sm"
        onClick={() =>
          onOpenAbi({
            chain: String(contract.chain ?? ""),
            address: String(contract.address),
            label: contract.label ?? undefined,
          })
        }
        // A submitted interface can still be replaced, a partial ABI pasted
        // in a hurry should be fixable by pasting the full one.
        disabled={!contract.chain}
      >
        {abiSubmitted ? "Replace ABI" : "Add ABI"}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => actions.remove(contract.address)}
        disabled={actions.removing}
      >
        Remove
      </Button>
    </div>
  );
}
