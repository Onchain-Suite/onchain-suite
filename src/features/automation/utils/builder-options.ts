import type {
  BuilderProjectContract,
  OnchainCatalogDefinition,
  OnchainCatalogResponse,
} from "@/automation/automation.service";
import type { PropertySelectOption } from "@/automation/components/flow-automation/property-select";
import { CHAIN_OPTIONS } from "@/automation/constants/builder";
import { eventTypes } from "@/automation/data";
import {
  type AutomationContractOption,
  resolveContractCatalog,
} from "@/automation/utils/contracts";
import type { ProjectSettingsAddressRow } from "@/settings";

export type {
  NamedRecord,
  SenderIdentityOption,
} from "@/automation/utils/builder-options-records";
export {
  buildCampaignOptions,
  buildFormOptions,
  buildSegmentOptions,
  buildSenderOptions,
  buildTagOptions,
} from "@/automation/utils/builder-options-records";
export { normalizeEmailTemplates } from "@/automation/utils/builder-options-templates";

/**
 * Keep a node's currently-stored value selectable even when it isn't in the
 * fetched catalog yet (list still loading, or a value typed before pickers
 * existed), so switching to a picker never silently drops the saved selection.
 */
export const ensureOption = (
  options: PropertySelectOption[],
  value: string,
  label?: string
): PropertySelectOption[] =>
  value && !options.some((o) => o.value === value)
    ? [{ value, label: label ?? value }, ...options]
    : options;

type OnchainChain = NonNullable<OnchainCatalogResponse["chains"]>[number];

/**
 * Chain picker options - dynamic from the backend catalog (every supported
 * network), falling back to the static list while the catalog loads. Mainnets
 * list first; testnets follow, tagged so a test deployment on Sepolia/Amoy is
 * reachable (teams trigger off testnets before going to mainnet).
 */
export const buildChainOptions = (
  catalog: Pick<OnchainCatalogResponse, "chains"> | undefined
): PropertySelectOption[] => {
  const chains: OnchainChain[] = catalog?.chains ?? [];
  if (chains.length === 0) return CHAIN_OPTIONS;
  const mainnets = chains.filter((c) => !c.testnet);
  const testnets = chains.filter((c) => c.testnet);
  return [
    { value: "all", label: "All chains" },
    ...mainnets.map((c) => ({ value: c.slug, label: c.label })),
    ...testnets.map((c) => ({
      value: c.slug,
      label: c.label,
      hint: "testnet",
    })),
  ];
};

/**
 * The trigger contract picker's list: the backend's indexed project contracts
 * first; project settings then the static list are fallbacks only.
 */
export const buildContractCatalog = (
  backendContracts: BuilderProjectContract[],
  savedContracts: ProjectSettingsAddressRow[] | undefined,
  fallbackContracts: AutomationContractOption[]
): AutomationContractOption[] => {
  if (backendContracts.length > 0) {
    return backendContracts
      .filter(
        (contract) =>
          typeof contract.address === "string" &&
          contract.address.trim().length > 0
      )
      .map((contract) => {
        const chain = contract.chain?.trim() ?? "";
        const name = contract.label?.trim() ?? "";
        return {
          address: contract.address,
          chain: chain.length > 0 ? chain : "Unknown",
          name: name.length > 0 ? name : contract.address,
        };
      });
  }
  return resolveContractCatalog(savedContracts, fallbackContracts);
};

/**
 * The event picker: the on-chain catalog's definitions, the static list when
 * the catalog is empty, then the Custom Events API names (30-day distinct) -
 * the app_event trigger's matching key is the plain event name.
 */
export const buildEventOptions = (
  definitions: OnchainCatalogDefinition[],
  appEventNames: string[]
): PropertySelectOption[] => {
  const seen = new Set<string>();
  const options: PropertySelectOption[] = [];
  for (const def of definitions) {
    const value = def.eventName ?? def.label;
    if (!value || seen.has(value)) continue;
    seen.add(value);
    options.push({ value, label: def.label ?? value });
  }
  if (options.length === 0) {
    for (const e of eventTypes) {
      seen.add(e);
      options.push({ value: e, label: e });
    }
  }
  for (const name of appEventNames) {
    if (seen.has(name)) continue;
    seen.add(name);
    options.push({ value: name, label: `${name} · app event` });
  }
  return options;
};

/**
 * Selecting a catalog event persists its runtime match identifiers on the
 * node (goldrushEventId, eventStandard, topic0, programId, instructionName
 * drive efficient runtime matching). These are internal wire keys, never
 * surfaced in the UI.
 */
export const buildEventDefinitionMap = (
  definitions: OnchainCatalogDefinition[]
): Map<string, OnchainCatalogDefinition> => {
  const map = new Map<string, OnchainCatalogDefinition>();
  for (const def of definitions) {
    const value = def.eventName ?? def.label;
    if (value && !map.has(value)) map.set(value, def);
  }
  return map;
};
