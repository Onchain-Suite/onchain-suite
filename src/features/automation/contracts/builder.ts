/** One trigger that published but registered no watch, so it will never fire.
 *  Persisted server-side (2026-08-31): it comes back from the automation detail,
 *  the builder load, both builder saves, discard and the status toggle - not
 *  only from the publish response - so the warning survives a reload. */
export type AutomationWatchSkip = {
  nodeId?: string;
  code?: string;
  reason?: string;
};

export type AutomationBuilderResponse = {
  automationId?: string;
  status?: string;
  triggerSpec?: unknown;
  version?: number | string;
  nodes?: unknown[];
  edges?: unknown[];
  settings?: unknown;
  updatedAt?: string;
  draftSavedAt?: string;
  builderWarnings?: unknown[];
  watchesSkipped?: AutomationWatchSkip[];
  [key: string]: unknown;
};

/** `GET /automations/{id}/nodes/{nodeId}/email-editor-session` - the hosted
 *  editor host, a design-scoped token, and the design id. */
export type NodeEmailEditorSession = {
  editorUrl?: string;
  token?: string;
  designId?: string;
  expiresAt?: string;
};

/** `GET /email-designs/{id}/email` - a node design's saved email. The builder
 *  reflects `subject`/`previewText` onto the node and stores `html` as the
 *  node's inline `body` so send_email sends it without a campaign/template. */
export type DesignEmailContent = {
  subject?: string;
  previewText?: string;
  html?: string;
  source?: { designId?: string };
  [key: string]: unknown;
};

/** One on-chain trigger's CURRENT subscription state, from
 *  `GET /automations/{id}/watches`. Distinct from `watchesSkipped`, which
 *  records what went wrong at the last sync: a watch can bind cleanly at
 *  publish and be marked `failed` by the reconciler later, and nothing else
 *  surfaces that. Treat anything but `live: true` as not firing. */
export type AutomationWatchTrigger = {
  nodeId: string;
  live: boolean;
  chain?: string;
  address?: string;
  topic0?: string;
  signature?: string | null;
  decodes?: boolean;
  actorPath?: string | null;
  watchStatus?: "active" | "draining" | "failed";
  /** null until the first event - and a stalled timestamp is the staleness
   *  signal for a subscription that quietly died. */
  lastEventAt?: string | null;
  lastError?: string | null;
  /** Set instead of the live fields when the trigger never bound. */
  code?: string;
  reason?: string;
};

export type AutomationWatchesResponse = {
  automationId?: string;
  status?: string;
  /** `"unavailable"` means the subscription read FAILED - not that nothing is
   *  subscribed. A missing live entry proves nothing in that state, so it must
   *  never render as a dead trigger. */
  subscriptions?: "known" | "unavailable" | string;
  triggers?: AutomationWatchTrigger[];
};

export type BuilderProjectContract = {
  chain: string;
  address: string;
  label?: string;
  icon?: string;
  foundational?: boolean;
  streaming?: boolean;
};

export type BuilderProjectContractsResponse = {
  defaultChain: string | null;
  defaultContract: { chain: string; address: string } | null;
  contracts: BuilderProjectContract[];
};

export type OnchainCatalogDefinition = {
  id: string;
  label: string;
  description?: string;
  chainFamily: string;
  standard?: string;
  eventName?: string;
  topic0?: string;
  topic0s?: string[];
  aliases?: string[];
  programIds?: string[];
  instructionNames?: string[];
  categories?: string[];
  defaultConfig?: Record<string, unknown>;
};

/** One issue from the builder `validate` endpoint. `nodeId` is set for
 *  node-scoped errors so the UI can point at the offending step; graph-level
 *  errors (empty flow, missing trigger) omit it. */
export type BuilderValidationIssue = {
  code?: string;
  message?: string;
  nodeId?: string;
};

export type OnchainCatalogResponse = {
  source: string;
  /** All supported networks from the backend registry - the chain picker's
   *  source of truth. `slug` is the stored value (the runtime resolves it).
   *  `testnet` lets the picker group mainnets and testnets separately. */
  chains?: {
    slug: string;
    label: string;
    family: string;
    testnet?: boolean;
  }[];
  chainFamilies: { id: string; label: string; chains: string[] }[];
  definitions: OnchainCatalogDefinition[];
};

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
