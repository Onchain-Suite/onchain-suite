// Add contract: the explorer lookup and contract event indexes.
// Mirrors onchain-backend `GET /contracts/explorer/chains`,
// `GET /contracts/explorer/lookup`, `GET|POST /contracts/indexes` and
// `DELETE /contracts/indexes/:id` (2026-12-09). Types only.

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
  createdAt: string;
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
