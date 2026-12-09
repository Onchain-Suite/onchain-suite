import { request } from "./audience-request";
import type {
  ContractExplorerDetail,
  ContractIndexView,
  CreateContractIndexInput,
  IndexableChain,
  ParsedAbi,
} from "./contracts";

export type {
  ContractExplorerDetail,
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
const DEFAULT_TIMEOUT_MS = 15_000;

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

  /** Stop following a contract. Events already indexed are kept. */
  stop(indexId: string, orgId?: string): Promise<ContractIndexView> {
    return request<ContractIndexView>(
      {
        method: "DELETE",
        url: `/contracts/indexes/${encodeURIComponent(indexId)}`,
        timeout: DEFAULT_TIMEOUT_MS,
      },
      orgId
    );
  },
};
