// Add contract: the explorer lookup and contract event indexes.
// Mirrors onchain-backend `GET /contracts/explorer/chains`,
// `GET /contracts/explorer/lookup`, `GET|POST /contracts/indexes` and
// `POST /contracts/indexes/:id/{stop,resume,retry}` (2026-12-09, stop and
// retry added in onchain-backend feat/contract-index-stop-retry; the older
// `DELETE /contracts/indexes/:id` is the same stop). Types only.

/** A chain whose contract events can be indexed (EVM, live RPC, eth_getLogs). */
export interface IndexableChain {
  slug: string;
  label: string;
  testnet: boolean;
  chainId: number;
}

export interface ExplorerEventInput {
  name: string;
  type: string;
  indexed: boolean;
}

export interface ExplorerEvent {
  name: string;
  /** Canonical, e.g. `Transfer(address,address,uint256)`. */
  signature: string;
  /** keccak256 of the signature, lowercase hex. What an index matches on. */
  topic0: string;
  inputs: ExplorerEventInput[];
  /** The argument read as the wallet that acted, or null when none fits. */
  actor: string | null;
}

/**
 * Where the ABI came from. `bytecode-twin` is inferred from identical code at
 * another address, so the backend reports it as not verified.
 */
export type ContractAbiSource =
  | "sourcify"
  | "explorer"
  | "proxy-implementation"
  | "bytecode-twin"
  | (string & {});

export interface ContractExplorerDetail {
  chain: string;
  chainLabel: string;
  chainId: number;
  /** EIP-55 checksummed. */
  address: string;
  name: string | null;
  verified: boolean;
  source: ContractAbiSource;
  /** Set when the address is a proxy; events are merged from the implementation. */
  proxy: { implementation: string; detectedBy: string } | null;
  compilerVersion: string | null;
  /** Null when no source knew it; "from deployment" then searches at create time. */
  deployment: { blockNumber: number | null; txHash: string | null } | null;
  events: ExplorerEvent[];
}

/**
 * Lookup failures the dialog branches on (`error.code`).
 * - ABI_NOT_FOUND (404): not verified anywhere we can read; offer the paste box.
 *   `details.explorer` is "plan" | "key" | "chain" | "network" when the miss
 *   was our explorer access rather than the contract.
 * - EXPLORER_RATE_LIMITED (429): try again in a moment, not "unverified".
 * - ADDRESS_INVALID / CHAIN_NOT_SUPPORTED / CHAIN_NOT_INDEXABLE (400).
 */
export type ContractLookupErrorCode =
  | "ABI_NOT_FOUND"
  | "EXPLORER_RATE_LIMITED"
  | "ADDRESS_INVALID"
  | "CHAIN_NOT_SUPPORTED"
  | "CHAIN_NOT_INDEXABLE"
  | "LOOKUP_FAILED";

/** `POST /automations/builder/contracts/parse-abi` for the paste fallback. */
export interface ParsedAbi {
  source: "pasted" | "signature";
  events: ExplorerEventDescriptor[];
}

/** An event as parse-abi returns it (the resolver's descriptor). */
export interface ExplorerEventDescriptor {
  name: string;
  signature: string;
  topic0: string;
  inputs: ExplorerEventInput[];
  /** Address arguments that could be the wallet, best guess first. */
  actorCandidates: string[];
}

/** QUEUED, PULLING, COMPLETED, FAILED, CANCELLED as the UI names them. */
export type ContractIndexPhase =
  "pending" | "backfilling" | "live" | "failed" | "stopped";

export type ContractIndexStartMode = "deployment" | "latest" | "block";

/** One chosen event of an index and how many of its logs were written. */
export interface ContractIndexEventCount {
  name: string;
  signature: string;
  topic0: string;
  count: number;
}

export interface ContractIndexView {
  id: string;
  chain: string;
  /** Checksummed as entered. */
  address: string;
  label: string | null;
  contractName: string | null;
  phase: ContractIndexPhase;
  /** Logs written to the activity feed so far, all chosen events together. */
  eventsIndexed: number;
  events: ContractIndexEventCount[];
  startMode: ContractIndexStartMode;
  fromBlock: number;
  /** Last block read, or null before the first slice. */
  scannedTo: number | null;
  headBlock: number | null;
  /** 0..1 through fromBlock..head; null before the first slice. */
  progress: number | null;
  lastEventAt: string | null;
  lastSliceAt: string | null;
  /** Why it failed, or a warning on a running index (e.g. the event cap). */
  error: string | null;
  /**
   * 1-based attempt: 1, then 2 and 3 for the two automatic retries. With
   * `nextRetryAt` set, the attempt the index is waiting to start.
   */
  attempt: number;
  /** Attempts before the index is failed (3: the first plus two retries). */
  maxAttempts: number;
  /** Automatic retries used so far. Reset by a good slice or a manual retry. */
  retryCount: number;
  /**
   * When the scheduled automatic retry runs (ISO), after six fatal errors in
   * a row: 5 minutes, then 30. Null when none is scheduled. The phase stays
   * pending, backfilling or live while it waits.
   */
  nextRetryAt: string | null;
  /**
   * Backing off from a transient provider error (timeout, 429, 5xx) until
   * this time (ISO). Never fails the index; null when not backing off.
   */
  backoffUntil: string | null;
  /** Human readable reason of the last failed read, no secrets; null when clean. */
  lastError: string | null;
  createdAt: string;
}

/**
 * Lifecycle failures (409, `error.code`):
 * - INDEX_NOT_STOPPED: resume on an index that is not stopped.
 * - INDEX_STOPPED: retry on a stopped index (resume it instead).
 * - EVENT_CAP_REACHED: retry on an index that hit its event limit.
 * - ALREADY_INDEXED: resume or retry while the contract was added again since.
 * - INDEX_BUSY: a slice kept writing; try again in a moment.
 */
export type ContractIndexActionErrorCode =
  | "INDEX_NOT_STOPPED"
  | "INDEX_STOPPED"
  | "EVENT_CAP_REACHED"
  | "ALREADY_INDEXED"
  | "INDEX_BUSY";

export type ContractIndexAction = "stop" | "resume" | "retry";

/**
 * `DELETE /contracts/indexes/:id` (onchain-backend, 2026-12-12): Remove. It
 * permanently deletes the index and every `onchain_events` row it wrote;
 * `POST .../stop` is the one that keeps them. 404 for an unknown index and
 * for one already deleted (a repeat is a no-op). 409 INDEX_BUSY when slices
 * kept winning the claim.
 */
export interface ContractIndexDeleteResult {
  deleted: true;
  /** Events the index had written when the delete claimed it; all are deleted. */
  eventsDeleted: number;
  /**
   * True for a large index: it is already gone from the list, and the
   * backend worker removes the rest of its events within a minute or two.
   */
  pending: boolean;
}

/**
 * `POST /contracts/indexes`. Errors: ALREADY_INDEXED (409, `details.indexId`),
 * EVENT_NOT_IN_ABI, START_BLOCK_INVALID, DEPLOYMENT_UNKNOWN, ABI_INVALID,
 * ABI_HAS_NO_EVENTS, CHAIN_UNREACHABLE (400), plus the lookup codes.
 */
export interface CreateContractIndexInput {
  chain: string;
  address: string;
  label?: string;
  /** topic0 of each chosen event. */
  topics: string[];
  /** A pasted ABI for an unverified contract; omitted, the server resolves it. */
  abi?: unknown;
  startMode: ContractIndexStartMode;
  /** Required when startMode is "block". */
  startBlock?: number;
}
