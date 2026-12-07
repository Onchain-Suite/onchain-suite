/** One selectable event, with how we know about it. */
export interface ContractEventOption {
  value: string;
  label: string;
  topic0?: string;
  signature?: string;
  /**
   * `abi` - from a verified ABI, so the list is COMPLETE.
   * `directory` - an unverified contract's topic, named by reverse lookup.
   * `observed` - seen emitted, but unnamed.
   * `catalog` - a well-known event, offered before a contract is chosen.
   */
  provenance?: "abi" | "directory" | "observed" | "catalog";
  recentCount?: number;
}

/**
 * One of the org's OTHER saved contracts that CAN fire the chosen preset.
 *
 * Returned only when the chosen contract cannot - a confirmed preset needs no
 * alternative, and offering one would imply the choice was wrong.
 */
export interface ContractSuggestion {
  chain: string | null;
  address: string;
  label?: string;
  /** The wanted event this contract actually emits. */
  event: string;
  /** Ready to display: says what to switch to and why. */
  reason: string;
  /** False when accepting it also changes the trigger's chain. */
  sameChain: boolean;
}

/**
 * A contract found ON CHAIN that emits the wanted event in the same
 * transactions as the one the user chose - but which they have NOT saved.
 *
 * Distinct from ContractSuggestion because the provenance changes what the UI
 * may claim. A saved contract is something they already told us about; this is
 * an inference from co-occurrence, and co-occurrence is not causation. It has
 * to read as "we found this, is it right?" rather than as a fact.
 */
export interface DiscoveredContract {
  address: string;
  topic0: string;
  /** Transactions (of those sampled) where it emitted the event. */
  transactions: number;
  /** How many transactions were sampled. */
  sampled: number;
  /** transactions / sampled. 1.0 means every single one. */
  consistency: number;
}

/**
 * Whether a preset trigger can fire on the chosen contract.
 *
 * Exactly three answers and no maybes - see the backend note. Only `confirmed`
 * justifies telling the user the trigger is ready; the other two must show the
 * event picker instead.
 */
export interface PresetEventMatch {
  triggerType: string;
  status: "confirmed" | "mismatch" | "unconfirmed";
  expects: string[];
  /** The concrete event, when confirmed - store THIS, not the preset name. */
  resolvedEvent: { name: string; signature?: string; topic0?: string } | null;
  /** Everything the contract emits, to pick from when not confirmed. */
  options: ContractEventOption[];
  message: string;
}

/** One event an uploaded ABI (EVM) or IDL (Solana) declares. */
export interface ContractInterfaceEvent {
  name: string;
  signature?: string;
  topic0?: string;
  discriminator?: string;
}

/** Input to `submitContractInterface`. */
export interface SubmitContractInterfaceParams {
  chain: string;
  address: string;
  artifact: unknown;
  family: "evm" | "solana";
}

/** Response of `POST .../contracts/interface`. `shared: true` is surprising, so the UI repeats it. */
export interface SubmitContractInterfaceResult {
  chain: string;
  address: string;
  family: "evm" | "solana";
  contractName: string | null;
  events: ContractInterfaceEvent[];
  instructions: string[];
  shared: boolean;
}

/** Response of `GET .../onchain/contract-events`. */
export interface ContractEventsResponse {
  events: ContractEventOption[];
  // A chosen contract resolves to its own events; `empty`/`unavailable`/
  // `unsupported` describe why there are none. `catalog` is only the
  // no-contract browse list.
  source: "live" | "empty" | "unavailable" | "unsupported" | "catalog";
  presetMatch?: PresetEventMatch;
  suggestions?: ContractSuggestion[];
  discovered?: DiscoveredContract[];
}

/** What `GET .../contracts/interface` returns. */
export type SubmittedInterface =
  | { submitted: false }
  | {
      submitted: true;
      family: "evm" | "solana";
      contractName: string | null;
      events: ContractInterfaceEvent[];
      instructions: string[];
      eventCount: number;
    };
