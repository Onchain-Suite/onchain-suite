import { parseAsStringLiteral } from "nuqs/server";

import type { AgentFailureGuidanceRule, QueryScope } from "../types/query";

export const DEFAULT_SQL_QUERY = "";

/**
 * Ceiling for SQL status polling. Every async op must be bounded - if the
 * backend never reports `completed`/`failed` within this window we stop
 * polling and render an explicit timeout state in the results area instead of
 * spinning forever.
 */
export const SQL_STATUS_POLL_TIMEOUT_MS = 90_000;
export const SQL_STATUS_POLL_INTERVAL_MS = 1_000;

/**
 * Idle ceiling for the agent SSE stream: if no event arrives for this long the
 * run is aborted and reported as a failure instead of spinning forever.
 */
export const AGENT_STREAM_IDLE_TIMEOUT_MS = 60_000;

export const ROWS_PER_PAGE = 8;

/** Rows requested per page of a SQL run's results. */
export const SQL_RESULTS_PAGE_SIZE = 50;

/** Columns shown in the structured result table before "show more". */
export const STRUCTURED_TABLE_COLUMN_LIMIT = 5;

// Internal bookkeeping columns that are noise in a chat answer: opaque record
// ids, raw rule JSON, internal flags. A marketer asking "how many subscribers"
// does not want an "id"/"criteria"/"starred" column. Hidden by default and shown
// only when a caller explicitly lists them in preferredColumns (i.e. the user
// asked for that field by name).
export const NOISE_COLUMNS = new Set([
  "id",
  "criteria",
  "starred",
  "organizationid",
  "organization_id",
  "orgid",
  "org_id",
  "tenantid",
  "tenant_id",
]);

/**
 * Maps a tool name to the human-facing data source(s) it draws on, so the
 * thinking timeline can show a small "On-chain" / "CRM" pill under a step (like
 * the reference design) without leaking internal tool names. Unknown tools get
 * no chip rather than a wrong one.
 */
export const TOOL_SOURCE_RULES: Array<[RegExp, string]> = [
  [/^(wallet_|contract_|token_|chain_)/, "On-chain"],
  [/^run_intelligence_sql/, "Product data"],
  [/^(contact_|campaign_|audience_|create_audience|recommend_)/, "CRM"],
  [/^(apply_play|create_campaign)/, "Automation"],
];

/**
 * Agent lifecycle events that are identical on every run (startup, loading the
 * resource/tool catalogs, a generic "next step") and so carry no per-question
 * signal. Hidden from the live thinking timeline so it reads as real reasoning,
 * not boilerplate.
 */
export const THINKING_NOISE_EVENTS = new Set([
  "started",
  "planner_ready",
  "resource_context",
  "tools_discovered",
  "step_started",
]);

/**
 * Translate known backend failure messages into guidance the user can act
 * on - a bare "503 … not configured" tells them nothing.
 */
export const MCP_FAILURE_GUIDANCE: AgentFailureGuidanceRule[] = [
  {
    // Any "not configured / not enabled" flavor from the agent backend. Covers
    // "mcp routing is not configured" and the legacy "GoldRush MCP is not
    // configured" string this environment still returns when the agent's
    // on-chain data provider isn't wired up.
    match:
      /\bis not configured\b|not configured|isn'?t configured|not enabled|isn'?t enabled/i,
    guidance:
      "The on-chain agent isn't enabled on this backend environment yet - an operator needs to configure its data provider on the server. Until then, SQL queries over your own audience and campaign data still work.",
  },
  {
    match: /unknown variant `?developer`?/i,
    guidance:
      'The backend\'s AI agent sent a message role ("developer") that its configured LLM provider doesn\'t accept. This is a backend configuration bug - the agent needs to use the "system" role (or an LLM endpoint that supports "developer") for this environment\'s model. Nothing on your side; flag it to the backend team.',
  },
  // Two different meters run out separately, so say which one. The backend's
  // own messages name them ("AI credit allowance…", "Onchain credit
  // allowance…") and carry codes; AI_CREDITS_EXCEEDED must be matched before
  // the onchain codes because CREDITS_EXCEEDED is a substring of it.
  {
    match: /AI_CREDITS_EXCEEDED|\bAI credit/i,
    guidance:
      "Your organization has used its AI credit allowance and the usage wallet can't cover the overage. Top up the wallet or upgrade in Settings → Billing.",
  },
  {
    match:
      /ONCHAIN_CREDITS_EXHAUSTED|REFRESH_EXCEEDS_CREDITS|\bCREDITS_EXCEEDED|onchain credit/i,
    guidance:
      "Your organization has used its Onchain credits for this month and the usage wallet can't cover more. Questions about your own audience and campaigns still work; onchain lookups resume after a top-up or upgrade in Settings → Billing.",
  },
  {
    // Only the backend's real code (common/plan-limits, 402 PLAN_LIMIT_EXCEEDED).
    // A generic sentence that merely contains "credit" falls through.
    match: /\bPLAN_LIMIT_EXCEEDED\b/i,
    guidance:
      "Your organization has reached a plan limit and the usage wallet can't cover the overage. Top up the wallet or upgrade in Settings → Billing.",
  },
  {
    match: /rate limit|too many requests/i,
    guidance:
      "You're sending requests faster than the API allows. Wait a few seconds and try again.",
  },
];

// Columns that mean the answer names people/wallets, so it can be acted on
// (email them, message them, save them) rather than only read.
export const AUDIENCE_COLUMN_HINTS = [
  "wallet",
  "address",
  "contact_id",
  "contactid",
  "holder",
  "owner",
  "recipient",
];

// Columns that hold an actual wallet ADDRESS (not, say, contact_id) - used to
// seed a segment from a chat answer that has no stored query behind it.
export const WALLET_COLUMN_HINTS = [
  "wallet",
  "address",
  "owner",
  "holder",
  "account",
];

/** EVM address (0x + 40 hex). */
export const EVM_ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;
/** Solana-style base58 address (32-44 chars). */
export const BASE58_ADDRESS_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/**
 * API envelope/pagination fields that sometimes leak through as "rows"
 * (e.g. a single row of { updated_at, cursor_after, quote_currency, items }
 * when a lookup returns no items). Rows with only these columns carry no
 * information a user can read.
 */
export const ENVELOPE_COLUMNS = new Set([
  "updated_at",
  "cursor_after",
  "cursor_before",
  "quote_currency",
  "items",
  "links",
  "pagination",
  "next_update_at",
]);

// Column names we treat as the category (x/legend) and the numeric measure when
// deriving a chart series from an arbitrary structured result.
// Wallet/holder/address columns come first: in holder-style results every row
// carries a constant token `name` ("Aerodrome"), so preferring `name` made every
// slice share one label. The distinguishing per-row value is the address, so the
// chart labels each slice by the (truncated) wallet. Segment/campaign/name still
// win for results that have no address column.
export const CHART_LABEL_COLUMNS = [
  "wallet",
  "holder",
  "address",
  "owner",
  "account",
  "label",
  "segment",
  "campaign",
  "name",
  "token",
  "symbol",
  "chain",
];
export const CHART_VALUE_COLUMNS = [
  "amount",
  "count",
  "value_usd",
  "usd_value",
  "value",
  "total",
  "balance",
  "holders",
  "share",
  "volume",
  "transactions",
];

/** Structured result kinds whose backend title is not worth showing. */
export const GENERIC_RESULT_KINDS: readonly string[] = [
  "generic_rows",
  "generic_object",
  "sql_result",
];

export const DEFAULT_MCP_CHAINS = [
  "eth-mainnet",
  "base-mainnet",
  "arbitrum-mainnet",
  "optimism-mainnet",
  "polygon-mainnet",
  "solana-mainnet",
] as const;

/**
 * The scope for agent runs. No UI changes protocol, chain or sector today, so
 * this is a constant (a stable reference, never rebuilt per render).
 */
export const DEFAULT_QUERY_SCOPE: QueryScope = {
  chains: [...DEFAULT_MCP_CHAINS],
  primaryChain: DEFAULT_MCP_CHAINS[0],
  sector: "general",
};

// Upload policy for chat attachments. The file goes to Azure via the shared
// storage endpoint; the server (ownership-checked) extracts its text and folds it
// into the prompt as data, so the content never rides the client request. Docs
// and data files only - no executables. 5 MB caps abuse; the server truncates
// the extracted text since context is bounded.
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_UPLOAD_RE = /\.(csv|tsv|txt|md|json|pdf)$/i;

/** The two surfaces QueryTab can show. */
export const QUERY_SURFACES = ["chat", "sql"] as const;

/**
 * `?tab=` selects the surface. Anything that is not a surface (`segments`, a
 * typo) falls back to chat, and a change replaces the history entry so the back
 * button does not step through surface flips.
 */
export const querySurfaceParser = parseAsStringLiteral(QUERY_SURFACES)
  .withDefault("chat")
  .withOptions({ history: "replace" });
