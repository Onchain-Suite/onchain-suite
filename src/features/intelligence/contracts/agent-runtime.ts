/**
 * Backend contracts for the Cerebra agent (`docs/backend.md` intelligence
 * section): assistant reply, agent query/run/plan bodies and responses.
 * Types only - no runtime code.
 */
import type { IntelligenceContractRef } from "./agent";

/** `POST /intelligence/query/agent/query` - the Cerebra assistant's reply. */
export interface AssistantReply {
  /** "answered" on success; other states surface as a plain message. */
  status?: string;
  /** The natural-language answer to show. */
  answer?: string;
  /** Threads follow-up questions in the same conversation. */
  conversationId?: string;
  /** Actions the agent proposes (not rendered by the lightweight panel yet). */
  proposedActions?: unknown[];
}

export interface IntelligenceAgentWalletDataBody {
  resourceType:
    | "balances"
    | "transactions"
    | "nft_holdings"
    | "portfolio_summary"
    | "enriched_activity";
  chain: string;
  subjectAddress: string;
  forceRefresh?: boolean;
  allowStale?: boolean;
  cacheScope?: "organization" | "user";
  limit?: number;
  cursor?: string;
  noSpam?: boolean;
}

export interface IntelligenceAgentQueryBody {
  conversationId?: string;
  message?: string;
  prompt?: string;
  sql?: string;
  protocol?: string;
  chain?: string;
  chains?: string[];
  contractAddress?: string;
  contractAddresses?: string[];
  contracts?: IntelligenceContractRef[];
  walletAddress?: string;
  walletAddresses?: string[];
  mode?: "fast" | "best" | "auto";
  maxSteps?: number;
  useProjectSettings?: boolean;
  useProtocolRegistry?: boolean;
  // Id of a file uploaded via /storage/upload/sync; the server resolves it to
  // text and folds it into the prompt as data (never the raw content client-side).
  attachmentFileId?: string;
}

export interface IntelligenceAgentStep {
  toolName?: string;
  title?: string;
  description?: string;
  preview?: unknown;
  [key: string]: unknown;
}

export type IntelligenceAgentStructuredResultKind =
  | "multichain_address_activity"
  | "multichain_balances"
  | "multichain_transactions"
  | "wallet_balances"
  | "historical_wallet_balances"
  | "native_token_balance"
  | "erc20_token_transfers"
  | "portfolio_value"
  | "token_holders"
  | "transaction"
  | "transaction_summary"
  | "transactions"
  | "block_transactions"
  | "nft_for_address"
  | "nft_check_ownership"
  | "token_approvals"
  | "bitcoin_hd_wallet_balances"
  | "bitcoin_non_hd_wallet_balances"
  | "bitcoin_transactions"
  | "historical_token_prices"
  | "gas_prices"
  | "log_events_by_address"
  | "log_events_by_topic"
  | "block"
  | "block_heights"
  // Org data + actions (the agent can act, behind an explicit confirm gate).
  | "retention_recommendations"
  | "sql_result"
  | "proposed_action"
  | "automation_created"
  | "generic_rows"
  | "generic_object"
  | string;

/**
 * A confirm-gated action the agent proposed but did NOT run. Arrives as the
 * single row of a `proposed_action` structuredResult: `{ proposed, tool,
 * summary, args }`. The UI shows `summary`, and on approve re-issues `tool` with
 * `{ ...args, confirm: true }` through `runIntelligenceTool`.
 */
export interface IntelligenceProposedAction {
  proposed: true;
  tool: string;
  summary: string;
  args: Record<string, unknown>;
}

/** Result of `POST /intelligence/tools/run`: an executed tool payload, or a fresh proposal when `confirm` was omitted. */
export type IntelligenceRunToolResponse = Record<string, unknown>;

export interface IntelligenceAgentStructuredResult {
  toolName?: string;
  kind: IntelligenceAgentStructuredResultKind;
  title?: string;
  summary?: string;
  rows: Array<Record<string, unknown>>;
  meta?: Record<string, unknown>;
}

export interface IntelligenceAgentQueryResponse {
  conversationId?: string;
  queryId?: string;
  mode?: "dynamic_agent" | "deterministic_fallback" | string;
  status?: "answered" | "needs_clarification" | string;
  answer?: string;
  question?: string;
  structuredResult?: IntelligenceAgentStructuredResult | null;
  rationale?: string;
  confidence?: number;
  plan?: unknown;
  steps?: IntelligenceAgentStep[];
  execution?: unknown;
  [key: string]: unknown;
}

export interface IntelligenceAgentTool {
  name: string;
  title?: string;
  description?: string;
  inputSchema?: unknown;
  outputSchema?: unknown;
}

export interface IntelligenceAgentToolsResponse {
  items: IntelligenceAgentTool[];
}

export interface IntelligenceAgentCatalogResponse {
  tools?: Array<Record<string, unknown>>;
  resources?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

export interface IntelligenceAgentResource {
  uri: string;
  name?: string;
  title?: string;
  description?: string;
  mimeType?: string;
  [key: string]: unknown;
}

export interface IntelligenceAgentResourcesResponse {
  items: IntelligenceAgentResource[];
}

export interface IntelligenceAgentRunBody {
  toolName: string;
  arguments?: Record<string, unknown>;
}

export interface IntelligenceAgentReadResourceBody {
  uri: string;
}

export interface IntelligenceAgentRunResponse {
  toolName?: string;
  arguments?: Record<string, unknown>;
  isError?: boolean;
  structuredContent?: unknown;
  textContent?: unknown;
  parsedText?: unknown;
  raw?: unknown;
  [key: string]: unknown;
}

export interface IntelligenceAgentReadResourceResponse {
  uri?: string;
  textContent?: unknown;
  parsedText?: unknown;
  raw?: unknown;
  [key: string]: unknown;
}

export interface IntelligenceAgentPlanResponse {
  intent?: string;
  supported?: boolean;
  protocol?: unknown;
  requestedChains?: string[];
  resolvedContracts?: Array<Record<string, unknown>>;
  sources?: unknown;
  execution?: unknown;
  warnings?: string[];
  [key: string]: unknown;
}
