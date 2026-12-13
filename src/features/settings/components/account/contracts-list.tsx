import { ContractRow } from "./contract-row";
import type { ContractRowActions } from "@/settings/hooks/use-contract-row-actions";
import type { ContractAbiTarget } from "@/settings/types/contract-abi";
import type { ProjectSettingsAddressRow } from "@/settings/types/project-settings";

interface ContractsListProps {
  /** The page of contracts to show. */
  contracts: ProjectSettingsAddressRow[];
  chainLabel: (slug?: string) => string;
  /** Event count of the submitted ABI, by contract address. */
  abiEventCounts: Map<string, number>;
  actions: ContractRowActions;
  onOpenAbi: (target: ContractAbiTarget) => void;
}

export function ContractsList({
  contracts,
  chainLabel,
  abiEventCounts,
  actions,
  onOpenAbi,
}: ContractsListProps) {
  return (
    <ul className="divide-y divide-border/50">
      {contracts.map((contract) => (
        <ContractRow
          key={`${contract.chain}-${contract.address}`}
          contract={contract}
          chainLabel={chainLabel(contract.chain)}
          abiEventCount={abiEventCounts.get(String(contract.address))}
          actions={actions}
          onOpenAbi={onOpenAbi}
        />
      ))}
    </ul>
  );
}
