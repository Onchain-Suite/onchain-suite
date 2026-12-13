"use client";

import { useState } from "react";

import { ListPager } from "@/components/common/list-pager";

import { SettingsCard } from "../settings-card";
import { ContractAddForm } from "./contract-add-form";
import { ContractsList } from "./contracts-list";
import { SettingsLoadError } from "./form-parts/settings-load-error";
import { RosterAddButton } from "./roster-add-button";
import { RosterEmptyState } from "./roster-empty-state";
import { RosterSkeleton } from "./roster-skeleton";
import { ContractInterfaceDialog } from "@/automation/client";
import { ROSTER_PER_PAGE } from "@/settings/constants/account-roster";
import { useContractAddForm } from "@/settings/hooks/use-contract-add-form";
import { useContractInterfaces } from "@/settings/hooks/use-contract-interfaces";
import { useContractRowActions } from "@/settings/hooks/use-contract-row-actions";
import { useContractsList } from "@/settings/hooks/use-contracts-list";
import { useProjectSettingsData } from "@/settings/hooks/use-project-settings-data";
import { useSupportedChains } from "@/settings/hooks/use-supported-chains";
import type { ContractAbiTarget } from "@/settings/types/contract-abi";
import { lastPageIndex, listedContracts } from "@/settings/utils/contract-rows";

export function ContractsCard() {
  const { organizationId, settings, isLoading, isError, retry } =
    useProjectSettingsData();
  const { chains, chainLabel } = useSupportedChains();
  const { contracts, pager } = useContractsList(settings);
  const abiEventCounts = useContractInterfaces(
    organizationId,
    settings?.contractAddresses
  );
  const actions = useContractRowActions(organizationId, settings);
  const [abiTarget, setAbiTarget] = useState<ContractAbiTarget | null>(null);
  const addForm = useContractAddForm({
    organizationId,
    settings,
    // The new contract is appended last - jump to its page so it's visible.
    // setPage is unclamped; the next render (with the added row) clamps it.
    onAdded: (saved) =>
      pager.setPage(
        lastPageIndex(
          listedContracts(saved?.contractAddresses).length,
          ROSTER_PER_PAGE
        )
      ),
  });

  return (
    <SettingsCard
      title="Contracts"
      description="Indexed into the on-chain intelligence pipeline. A fee rate on a contract lets Estimated LTV count what wallets pay the project through it."
      action={
        !addForm.adding ? (
          <RosterAddButton
            label="Add contract"
            onClick={addForm.open}
            disabled={!organizationId}
          />
        ) : null
      }
    >
      {addForm.adding ? (
        <ContractAddForm form={addForm} chains={chains} />
      ) : null}

      {isLoading ? (
        <RosterSkeleton />
      ) : isError ? (
        <SettingsLoadError
          message="Couldn't load your contracts."
          onRetry={retry}
        />
      ) : contracts.length === 0 && !addForm.adding ? (
        <RosterEmptyState title="No contracts yet">
          Add contract addresses to start indexing holders and activity.
        </RosterEmptyState>
      ) : contracts.length > 0 ? (
        <ContractsList
          contracts={pager.items}
          chainLabel={chainLabel}
          abiEventCounts={abiEventCounts}
          actions={actions}
          onOpenAbi={setAbiTarget}
        />
      ) : null}
      <ListPager pagination={pager} label="contracts" />
      {abiTarget ? (
        <ContractInterfaceDialog
          open
          onOpenChange={(next) => {
            if (!next) setAbiTarget(null);
          }}
          chain={abiTarget.chain}
          address={abiTarget.address}
          label={abiTarget.label}
          organizationId={organizationId ?? undefined}
        />
      ) : null}
    </SettingsCard>
  );
}

export default ContractsCard;
