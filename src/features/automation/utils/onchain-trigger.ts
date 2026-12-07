import type { OnchainCatalogDefinition } from "@/automation/automation.service";
import {
  fromBaseUnits,
  toBaseUnits,
} from "@/automation/components/flow-automation/amount-threshold-field";
import type {
  ContractEventOption,
  ContractEventsResponse,
  ContractSuggestion,
  DiscoveredContract,
  PresetEventMatch,
} from "@/automation/contracts";
import type {
  AmountDraft,
  ContractEventKey,
  ContractEventPickerOption,
  ContractHintKind,
  ThresholdChange,
} from "@/automation/types/onchain-trigger";
import { asString } from "@/automation/utils/coerce";

/** The chain a trigger watches when none is chosen. */
export const DEFAULT_TRIGGER_CHAIN = "eth-mainnet";

/** The contract address as typed (untrimmed), for controlled inputs. */
export const readContractValue = (nodeData: Record<string, unknown>): string =>
  asString(nodeData.contractAddress) || asString(nodeData.contract);

/** The contract address to resolve events for: trimmed, `""` when unset. */
export const readContractAddress = (
  nodeData: Record<string, unknown>
): string =>
  asString(nodeData.contractAddress).trim() ||
  asString(nodeData.contract).trim();

/** The chain to resolve on: the node's, else the default. */
export const readResolvedChain = (nodeData: Record<string, unknown>): string =>
  asString(nodeData.chain).trim() || DEFAULT_TRIGGER_CHAIN;

/** The stored `gte` threshold on the decoded `value`, in base units; `""` if none. */
export const readStoredBase = (nodeData: Record<string, unknown>): string => {
  if (!Array.isArray(nodeData.filters)) return "";
  const filter = (nodeData.filters as Array<Record<string, unknown>>).find(
    (f) => f?.path === "value" && String(f?.operator ?? "").startsWith("g")
  );
  return asString(filter?.value);
};

/**
 * The text to show in the amount field: the draft while it still matches the
 * stored filter (a half-typed "1." is not the stored value), else the stored
 * amount, or `""` when the decimals are invalid.
 */
export const resolveAmountText = (
  draft: AmountDraft | null,
  storedBase: string,
  decimals: number | null
): string => {
  if (draft && (draft.base === storedBase || draft.from === storedBase)) {
    return draft.text;
  }
  return decimals === null ? "" : fromBaseUnits(storedBase, decimals);
};

/**
 * What typing in the amount field commits. Written as `gte` on the decoded
 * `value`; cleared (`exists`) when the amount is unusable, so a half-typed
 * number never becomes a threshold of zero that matches everything.
 */
export const buildThresholdChange = (
  nextAmount: string,
  nextDecimals: number,
  storedBase: string
): ThresholdChange => {
  const base = toBaseUnits(nextAmount, nextDecimals);
  return {
    draft: { text: nextAmount, base: base ?? "", from: storedBase },
    patch: {
      amountDecimals: nextDecimals,
      filters: base
        ? [{ path: "value", operator: "gte", value: base }]
        : [{ path: "value", operator: "exists" }],
    },
  };
};

/** The node patch for choosing an event, wired with its runtime match keys. */
export const buildEventPatch = (
  event: string,
  def: OnchainCatalogDefinition | undefined,
  real: ContractEventKey | undefined
): Record<string, unknown> => ({
  event,
  ...(def
    ? {
        // Wire key the runtime matches on; internal, never shown in the UI.
        goldrushEventId: def.id,
        eventStandard: def.standard,
        chainFamily: def.chainFamily,
        topic0: def.topic0,
        programId: def.programIds?.[0],
        instructionName: def.instructionNames?.[0],
      }
    : {}),
  // Prefer the contract's own topic0 so a real event that isn't in the
  // catalog still matches at runtime.
  ...(real?.topic0 ? { topic0: real.topic0 } : {}),
});

/** Accepting a saved-contract suggestion; sets the chain too when it differs. */
export const buildSuggestionPatch = (
  s: ContractSuggestion
): Record<string, unknown> => ({
  contractAddress: s.address,
  contract: s.address,
  ...(s.chain ? { chain: s.chain } : {}),
  event: s.event,
});

/** Accepting an on-chain discovered contract. */
export const buildDiscoveredPatch = (
  d: DiscoveredContract
): Record<string, unknown> => ({
  contractAddress: d.address,
  contract: d.address,
});

/** The patch for a pasted address, trimmed. */
export const buildPastedAddressPatch = (
  raw: string
): Record<string, unknown> => {
  const address = raw.trim();
  return { contractAddress: address, contract: address };
};

/** The count IS the confidence, so it is stated rather than turned into a label. */
export const discoveredCopy = (d: DiscoveredContract): string =>
  d.transactions >= d.sampled
    ? `Emitted it in all ${d.sampled} recent transactions checked.`
    : `Emitted it in ${d.transactions} of ${d.sampled} recent transactions checked.`;

/** A stable key for a suggestion row. */
export const suggestionKey = (s: ContractSuggestion): string =>
  `${s.chain ?? ""}:${s.address}`;

/** The picker options for a contract's own events. */
export const toEventOptions = (
  events: readonly ContractEventOption[] | undefined
): ContractEventPickerOption[] =>
  (events ?? []).map((e) => ({ value: e.value, label: e.label }));

/** Real events keyed by value, first one wins, keeping their own topic0. */
export const toEventKeyMap = (
  events: readonly ContractEventOption[] | undefined
): Map<string, ContractEventKey> => {
  const map = new Map<string, ContractEventKey>();
  for (const e of events ?? []) {
    if (!map.has(e.value)) map.set(e.value, { topic0: e.topic0 });
  }
  return map;
};

interface InterfaceHelpInput {
  contractAddress: string;
  isFetching: boolean;
  presetMatch: PresetEventMatch | undefined;
  source: ContractEventsResponse["source"] | undefined;
  optionCount: number;
}

/**
 * Pasting an interface is the fix whenever we could not read the contract's
 * events: unconfirmed or mismatched preset, an empty source, or no options.
 */
export const shouldOfferInterface = ({
  contractAddress,
  isFetching,
  presetMatch,
  source,
  optionCount,
}: InterfaceHelpInput): boolean =>
  contractAddress.length > 0 &&
  !isFetching &&
  (presetMatch?.status === "unconfirmed" ||
    presetMatch?.status === "mismatch" ||
    source === "empty" ||
    optionCount === 0);

interface ContractHintInput {
  hasImpliedEvent: boolean;
  contractAddress: string;
  isFetching: boolean;
  presetMatch: PresetEventMatch | undefined;
}

/** Which sentence belongs under the contract inputs. */
export const contractHintKind = ({
  hasImpliedEvent,
  contractAddress,
  isFetching,
  presetMatch,
}: ContractHintInput): ContractHintKind => {
  if (!hasImpliedEvent) return "manual";
  if (!contractAddress) return "pick";
  if (isFetching) return "checking";
  if (presetMatch?.status === "confirmed") return "confirmed";
  if (presetMatch?.status === "mismatch") return "mismatch";
  if (presetMatch?.status === "unconfirmed") return "unconfirmed";
  return "default";
};

/** The event picker's placeholder for the current contract/loading state. */
export const eventPlaceholder = (
  contractAddress: string,
  isFetching: boolean
): string => {
  if (!contractAddress) return "Select a contract first";
  return isFetching ? "Loading events…" : "Select event";
};

/** The event the picker shows: the node's, else the preset's resolved one. */
export const eventSelectValue = (
  nodeData: Record<string, unknown>,
  presetMatch: PresetEventMatch | undefined
): string =>
  asString(nodeData.event) ||
  (presetMatch?.status === "confirmed"
    ? (presetMatch.resolvedEvent?.name ?? "")
    : "");
