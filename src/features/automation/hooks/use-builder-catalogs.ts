"use client";

import { useQuery } from "@tanstack/react-query";
import { createElement, useMemo } from "react";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { automationBuilderQueries } from "@/automation/automation-builder.queries";
import { LibraryIcon } from "@/automation/components/flow-automation/node-icons";
import { mockContracts } from "@/automation/data";
import type { Node } from "@/automation/types/flow-graph";
import {
  buildCatalog,
  type CatalogEntry,
  CLIENT_TRIGGER_TYPES,
  CURATED_ACTION_COPY,
  CURATED_TRIGGER_COPY,
  FIXED_ACTIONS,
  FIXED_TRIGGERS,
} from "@/automation/utils/builder-catalog";
import {
  KNOWN_ACTION_TYPES,
  KNOWN_TRIGGER_TYPES,
} from "@/automation/utils/builder-graph";
import {
  buildStepGroups,
  buildSvmMap,
  buildTriggerGroups,
  buildTriggerKindOptions,
  type MenuCatalogItem,
} from "@/automation/utils/builder-menus";
import { flowChainOf } from "@/automation/utils/builder-nodes";
import {
  buildChainOptions,
  buildContractCatalog,
  buildEventDefinitionMap,
  buildEventOptions,
} from "@/automation/utils/builder-options";
import { projectSettingsQueries } from "@/settings";

const withIcon = (entry: CatalogEntry): MenuCatalogItem => ({
  ...entry,
  icon: createElement(LibraryIcon, { type: entry.type }),
});

/**
 * The builder's catalogs: which triggers/actions exist (live from the backend,
 * with the documented list as fallback), the palettes built from them, and the
 * chain / contract / event pickers an on-chain trigger needs.
 */
export function useBuilderCatalogs(nodes: Node[]) {
  const catalogTypesQuery = useQuery(automationBuilderQueries.catalogTypes());
  const liveTriggers = catalogTypesQuery.data?.triggers;
  const liveActions = catalogTypesQuery.data?.actions;

  const svmByTriggerType = useMemo(
    () => buildSvmMap(liveTriggers ?? []),
    [liveTriggers]
  );

  const supportedTriggerTypes = useMemo(() => {
    const live = liveTriggers ?? [];
    return new Set([
      ...(live.length > 0 ? live.map((t) => t.type) : KNOWN_TRIGGER_TYPES),
      // Kept supported regardless of the live catalog, which never lists it.
      ...CLIENT_TRIGGER_TYPES,
    ]);
  }, [liveTriggers]);
  const supportedActionTypes = useMemo(() => {
    const live = liveActions ?? [];
    return new Set(
      live.length > 0 ? live.map((a) => a.type) : KNOWN_ACTION_TYPES
    );
  }, [liveActions]);
  const supportedNodeTypes = useMemo(
    () => new Set([...supportedTriggerTypes, ...supportedActionTypes]),
    [supportedActionTypes, supportedTriggerTypes]
  );

  const triggerCatalog = useMemo(() => {
    const built = buildCatalog(
      liveTriggers ?? [],
      CURATED_TRIGGER_COPY,
      FIXED_TRIGGERS,
      supportedTriggerTypes
    ).map(withIcon);
    // The live catalog never lists client-only triggers, so append their curated
    // copy when the build did not already include them (it does in the fallback).
    const present = new Set(built.map((t) => t.type));
    const extra = CLIENT_TRIGGER_TYPES.filter((type) => !present.has(type))
      .map((type) => CURATED_TRIGGER_COPY.get(type))
      .filter((entry): entry is CatalogEntry => entry !== undefined)
      .map(withIcon);
    return [...built, ...extra];
  }, [liveTriggers, supportedTriggerTypes]);

  const actionCatalog = useMemo(
    () =>
      buildCatalog(
        liveActions ?? [],
        CURATED_ACTION_COPY,
        FIXED_ACTIONS,
        supportedActionTypes
      ).map(withIcon),
    [liveActions, supportedActionTypes]
  );

  const flowChain = useMemo(() => flowChainOf(nodes), [nodes]);

  const triggerGroups = useMemo(
    () => buildTriggerGroups(triggerCatalog, svmByTriggerType, flowChain),
    [triggerCatalog, svmByTriggerType, flowChain]
  );
  const stepGroups = useMemo(
    () => buildStepGroups(actionCatalog),
    [actionCatalog]
  );
  const triggerKindOptions = useMemo(
    () => buildTriggerKindOptions(triggerGroups),
    [triggerGroups]
  );

  const { organizationId: accountOrgId } = useAccountOrg();
  const projectSettingsQuery = useQuery({
    ...projectSettingsQueries.detail(accountOrgId),
    enabled: Boolean(accountOrgId),
  });
  const savedContracts = projectSettingsQuery.data?.contractAddresses;
  const hasSavedContracts = (savedContracts?.length ?? 0) > 0;

  // Builder-scoped contract list from the backend (indexed project contracts);
  // project settings then the static list are fallbacks only.
  const builderContractsQuery = useQuery(
    automationBuilderQueries.projectContracts()
  );
  // On-chain event catalog - backend source of truth for the event picker
  // (normalized EVM + Solana definitions).
  const onchainCatalogQuery = useQuery(
    automationBuilderQueries.onchainCatalog()
  );
  // Custom Events API names (30-day distinct), merged into the event picker.
  const eventsCatalogQuery = useQuery(automationBuilderQueries.eventsCatalog());

  const definitions = onchainCatalogQuery.data?.definitions;
  const backendContracts = builderContractsQuery.data?.contracts;

  const chainOptions = useMemo(
    () => buildChainOptions(onchainCatalogQuery.data),
    [onchainCatalogQuery.data]
  );
  const contractCatalog = useMemo(
    () =>
      buildContractCatalog(
        backendContracts ?? [],
        savedContracts,
        mockContracts
      ),
    [backendContracts, savedContracts]
  );
  const eventOptions = useMemo(
    () => buildEventOptions(definitions ?? [], eventsCatalogQuery.data ?? []),
    [definitions, eventsCatalogQuery.data]
  );
  const eventDefinitionByValue = useMemo(
    () => buildEventDefinitionMap(definitions ?? []),
    [definitions]
  );

  return {
    supportedNodeTypes,
    svmByTriggerType,
    triggerCatalog,
    actionCatalog,
    triggerGroups,
    stepGroups,
    triggerKindOptions,
    chainOptions,
    contractCatalog,
    eventOptions,
    eventDefinitionByValue,
    appEventNames: eventsCatalogQuery.data,
    hasSavedContracts,
  };
}

export type BuilderCatalogs = ReturnType<typeof useBuilderCatalogs>;
