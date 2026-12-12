"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type { OnchainCatalogDefinition } from "@/automation/automation.service";
import {
  automationBuilderKeys,
  automationBuilderQueries,
} from "@/automation/automation-builder.queries";
import type {
  ContractEventsResponse,
  ContractSuggestion,
  DiscoveredContract,
  PresetEventMatch,
} from "@/automation/contracts";
import type {
  AmountDraft,
  ContractEventPickerOption,
} from "@/automation/types/onchain-trigger";
import { readAmountDecimals } from "@/automation/utils/amount-decimals";
import {
  solanaVerdict,
  type SvmSupport,
} from "@/automation/utils/builder-catalog";
import {
  buildEventPatch,
  buildThresholdChange,
  readContractAddress,
  readResolvedChain,
  readStoredBase,
  resolveAmountText,
  shouldOfferInterface,
  toEventKeyMap,
  toEventOptions,
} from "@/automation/utils/onchain-trigger";

export interface UseOnchainTriggerFieldsParams {
  nodeData: Record<string, unknown>;
  onChange: (patch: Record<string, unknown>) => void;
  schemaType: string;
  hasImpliedEvent: boolean;
  svm?: SvmSupport;
  eventDefinitionByValue: Map<string, OnchainCatalogDefinition>;
}

export interface OnchainTriggerModel {
  contractAddress: string;
  resolvedChain: string;
  isSolana: boolean;
  isFetching: boolean;
  presetMatch: PresetEventMatch | undefined;
  presetConfirmed: boolean;
  suggestions: ContractSuggestion[];
  discovered: DiscoveredContract[];
  source: ContractEventsResponse["source"] | undefined;
  contractEventOptions: ContractEventPickerOption[];
  interfaceWouldHelp: boolean;
  decimals: number | null;
  amountText: string;
  svmVerdict: SvmSupport | null;
  interfaceDialogOpen: boolean;
  setInterfaceDialogOpen: (open: boolean) => void;
  setThreshold: (amount: string, decimals: number) => void;
  selectEvent: (event: string) => void;
  onInterfaceSubmitted: () => void;
}

const NO_SUGGESTIONS: ContractSuggestion[] = [];
const NO_DISCOVERED: DiscoveredContract[] = [];

/**
 * Everything the on-chain trigger panel knows beyond its node data: the
 * contract's event resolution (one cached query per chain, address and
 * preset), the amount draft, and the interface dialog.
 */
export function useOnchainTriggerFields({
  nodeData,
  onChange,
  schemaType,
  hasImpliedEvent,
  svm,
  eventDefinitionByValue,
}: UseOnchainTriggerFieldsParams): OnchainTriggerModel {
  const queryClient = useQueryClient();
  const [ui, setUi] = useState<OnchainTriggerUiState>({
    draft: null,
    dialogOpen: false,
  });

  const storedBase = readStoredBase(nodeData);
  // Decimals are the user's declaration about the token, not something the
  // chain tells us, so they are kept on the node rather than inferred.
  const decimals = readAmountDecimals(nodeData.amountDecimals);
  const amountText = resolveAmountText(ui.draft, storedBase, decimals);

  const contractAddress = readContractAddress(nodeData);
  const resolvedChain = readResolvedChain(nodeData);

  // Fetched for presets too: a preset implies its event, which is true until
  // the contract does not emit it and the trigger is silently dead.
  const query = useQuery({
    ...automationBuilderQueries.contractEvents(
      resolvedChain,
      contractAddress,
      hasImpliedEvent ? schemaType : ""
    ),
    enabled: contractAddress.length > 0,
  });
  const { data } = query;
  const presetMatch = data?.presetMatch;
  const source = data?.source;

  const contractEventOptions = useMemo(
    () => toEventOptions(data?.events),
    [data]
  );
  // Real events carry their own topic0 so selecting one wires the runtime
  // match key even when the event isn't in the well-known catalog.
  const eventKeys = useMemo(() => toEventKeyMap(data?.events), [data]);

  const setThreshold = useStableCallback(
    (amount: string, nextDecimals: number) => {
      const change = buildThresholdChange(amount, nextDecimals, storedBase);
      setUi((s) => ({ ...s, draft: change.draft }));
      onChange(change.patch);
    }
  );
  const selectEvent = useStableCallback((event: string) =>
    onChange(
      buildEventPatch(
        event,
        eventDefinitionByValue.get(event),
        eventKeys.get(event)
      )
    )
  );
  const setInterfaceDialogOpen = useStableCallback((open: boolean) =>
    setUi((s) => ({ ...s, dialogOpen: open }))
  );
  // The dialog invalidates its own lookup, but the event list is keyed on the
  // trigger as well, so every contract-events query is refreshed.
  const onInterfaceSubmitted = useStableCallback(() => {
    queryClient
      .invalidateQueries({
        queryKey: automationBuilderKeys.contractEventsAll(),
      })
      .catch(() => undefined);
  });

  return {
    contractAddress,
    resolvedChain,
    isSolana: resolvedChain.toLowerCase().startsWith("solana"),
    isFetching: query.isFetching,
    presetMatch,
    presetConfirmed: presetMatch?.status === "confirmed",
    suggestions: data?.suggestions ?? NO_SUGGESTIONS,
    discovered: data?.discovered ?? NO_DISCOVERED,
    source,
    contractEventOptions,
    interfaceWouldHelp: shouldOfferInterface({
      contractAddress,
      isFetching: query.isFetching,
      presetMatch,
      source,
      optionCount: contractEventOptions.length,
    }),
    decimals,
    amountText,
    svmVerdict: solanaVerdict(svm, resolvedChain),
    interfaceDialogOpen: ui.dialogOpen,
    setInterfaceDialogOpen,
    setThreshold,
    selectEvent,
    onInterfaceSubmitted,
  };
}

interface OnchainTriggerUiState {
  draft: AmountDraft | null;
  dialogOpen: boolean;
}
