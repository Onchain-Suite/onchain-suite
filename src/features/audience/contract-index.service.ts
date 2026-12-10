import { request } from "./audience-request";
import type {
  ContractExplorerDetail,
  ContractIndexAction,
  ContractIndexDeleteResult,
  ContractIndexView,
  CreateContractIndexInput,
  IndexableChain,
  ParsedAbi,
} from "./contracts";

export type {
  ContractExplorerDetail,
  ContractIndexAction,
  ContractIndexDeleteResult,
  ContractIndexView,
  CreateContractIndexInput,
  IndexableChain,
  ParsedAbi,
} from "./contracts";

/**
 * Explorer lookups can walk Sourcify, the block explorer (with a retry on a
 * rate limit) and on-chain proxy slots; 30s bounds the worst case so the
 * dialog never waits forever. Creating an index may search for the deploy
 * block, which is a few dozen RPC reads.
 */
export const CONTRACT_LOOKUP_TIMEOUT_MS = 30_000;
export const CONTRACT_INDEX_CREATE_TIMEOUT_MS = 45_000;
/**
 * Remove deletes up to a batch of events in one transaction and keeps going
 * for about 8s before the worker takes over, so 30s bounds it with room.
 */
export const CONTRACT_INDEX_DELETE_TIMEOUT_MS = 30_000;
const DEFAULT_TIMEOUT_MS = 15_000;

/** `POST /contracts/indexes/:id/{action}`; 409 codes in ContractIndexActionErrorCode. */
function postIndexAction(
  action: ContractIndexAction,
  indexId: string,
  orgId?: string
): Promise<ContractIndexView> {
  return request<ContractIndexView>(
    {
      method: "POST",
      url: `/contracts/indexes/${encodeURIComponent(indexId)}/${action}`,
      timeout: DEFAULT_TIMEOUT_MS,
    },
    orgId
  );
}

/**
 * Add contract: the explorer lookup (`/contracts/explorer/*`), the paste-ABI
 * parser and contract event indexes (`/contracts/indexes`). The explorer key
 * never reaches the browser; every lookup goes through the backend.
 */
export const contractIndexService = {
  async chains(orgId?: string): Promise<IndexableChain[]> {
    const res = await request<{ chains: IndexableChain[] }>(
      {
        method: "GET",
        url: "/contracts/explorer/chains",
        timeout: DEFAULT_TIMEOUT_MS,
      },
      orgId
    );
    return res?.chains ?? [];
  },

  lookup(
    chain: string,
    address: string,
    signal?: AbortSignal,
    orgId?: string
  ): Promise<ContractExplorerDetail> {
    return request<ContractExplorerDetail>(
      {
        method: "GET",
        url: "/contracts/explorer/lookup",
        params: { chain, address },
        timeout: CONTRACT_LOOKUP_TIMEOUT_MS,
        signal,
      },
      orgId
    );
  },

  /** Read a pasted ABI into events, for a contract that is not verified. */
  parseAbi(abi: unknown, orgId?: string): Promise<ParsedAbi> {
    return request<ParsedAbi>(
      {
        method: "POST",
        url: "/automations/builder/contracts/parse-abi",
        data: { abi },
        timeout: DEFAULT_TIMEOUT_MS,
      },
      orgId
    );
  },

  async list(orgId?: string): Promise<ContractIndexView[]> {
    const res = await request<{ indexes: ContractIndexView[] }>(
      { method: "GET", url: "/contracts/indexes", timeout: DEFAULT_TIMEOUT_MS },
      orgId
    );
    return res?.indexes ?? [];
  },

  create(
    input: CreateContractIndexInput,
    orgId?: string
  ): Promise<ContractIndexView> {
    return request<ContractIndexView>(
      {
        method: "POST",
        url: "/contracts/indexes",
        data: input,
        timeout: CONTRACT_INDEX_CREATE_TIMEOUT_MS,
      },
      orgId
    );
  },

  /**
   * Stop following a contract. Events already indexed are kept, and a read
   * in flight writes nothing once the stop lands.
   */
  stop(indexId: string, orgId?: string): Promise<ContractIndexView> {
    return postIndexAction("stop", indexId, orgId);
  },

  /**
   * Remove: permanently delete the index and every event it wrote. Not
   * reversible; Stop is the one that keeps the events.
   */
  remove(indexId: string, orgId?: string): Promise<ContractIndexDeleteResult> {
    return request<ContractIndexDeleteResult>(
      {
        method: "DELETE",
        url: `/contracts/indexes/${encodeURIComponent(indexId)}`,
        timeout: CONTRACT_INDEX_DELETE_TIMEOUT_MS,
      },
      orgId
    );
  },

  /** Start a stopped index again from where it stopped. */
  resume(indexId: string, orgId?: string): Promise<ContractIndexView> {
    return postIndexAction("resume", indexId, orgId);
  },

  /**
   * Retry a failed index now (or skip a scheduled automatic retry). Resets
   * the attempt counter and resumes from the saved cursor.
   */
  retry(indexId: string, orgId?: string): Promise<ContractIndexView> {
    return postIndexAction("retry", indexId, orgId);
  },
};
