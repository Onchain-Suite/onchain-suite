/**
 * Backend contracts for running, reading and suggesting SQL queries
 * (`docs/backend.md` intelligence section). Types only - no runtime code.
 */

export type IntelligenceQueryStatus =
  "running" | "completed" | "failed" | string;

export interface IntelligenceQueryResultColumn {
  key?: string;
  name?: string;
  label?: string;
  type?: string;
}

export interface IntelligenceQueryRunResponse {
  queryId: string;
  status: IntelligenceQueryStatus;
  resultSummary?: string | null;
  provider?: string;
  // Backend contract: columns are { key, label?, type? }. `name` kept for
  // backward-compat with older responses.
  columns?: IntelligenceQueryResultColumn[];
  rows?: Array<Record<string, unknown>> | unknown[];
  totalRows?: number;
  cache?: Record<string, unknown>;
  summary?: Record<string, unknown>;
}

export interface IntelligenceQueryValidateResponse {
  valid: boolean;
  suggestions?: string[];
}

export interface IntelligenceQueryHistoryItem {
  queryId: string;
  id?: string;
  query: string;
  status: IntelligenceQueryStatus;
  createdAt?: string;
  updatedAt?: string;
  resultSummary?: string;
  provider?: string;
  cacheHit?: boolean;
  metadata?: Record<string, unknown>;
}

export interface IntelligenceQueryStatusResponse {
  queryId: string;
  status: IntelligenceQueryStatus;
  error?: string;
  updatedAt?: string;
}

export interface IntelligenceQueryResultsResponse {
  rows: Array<Record<string, unknown>> | unknown[];
  total: number;
}

export interface IntelligenceQuerySummaryResponse {
  summary: string;
  winbackPotential?: string;
  score?: number;
}

export interface IntelligenceQuerySaveResponse {
  reportId?: string;
  success?: boolean;
}

export interface IntelligenceQueryStarter {
  id: string;
  title: string;
  description?: string;
  category?: string;
  tags?: string[];
  query: string;
}

export interface IntelligenceQueryStartersResponse {
  items: IntelligenceQueryStarter[];
}

export interface IntelligenceQuerySuggestionRequest {
  prompt?: string;
  protocol?: string;
  sector?:
    | "nft"
    | "defi"
    | "gaming"
    | "meme"
    | "dao"
    | "payments"
    | "infrastructure"
    | "general";
  chain?: string;
  contractAddresses?: string[];
  goal?: string;
  limit?: number;
  includeSql?: boolean;
  mode?: "fast" | "best";
}

export interface IntelligenceQuerySuggestion {
  id: string;
  title: string;
  prompt?: string;
  reason?: string;
  sector?: string;
  goal?: string;
  tags?: string[];
  suggestedTables?: string[];
  sqlDraft?: string;
  starterQuery?: IntelligenceQueryStarter | Record<string, unknown> | null;
  warnings?: string[];
  confidence?: number;
}

export interface IntelligenceQuerySuggestionsResponse {
  source?: string;
  summary?: string;
  context?: Record<string, unknown>;
  suggestions: IntelligenceQuerySuggestion[];
}

export interface IntelligenceProtocolRegistryEntry {
  id: string;
  name: string;
  slug?: string;
  sector?: string;
  chain?: string;
  contractAddresses?: string[];
  aliases?: string[];
  metadata?: Record<string, unknown>;
  updatedAt?: string;
}

export interface IntelligenceProtocolRegistryListResponse {
  items: IntelligenceProtocolRegistryEntry[];
}

export interface IntelligenceQuerySuggestionTrackRequest {
  selected?: boolean;
  executed?: boolean;
  saved?: boolean;
  convertedToSegment?: boolean;
  convertedToCampaign?: boolean;
  metadata?: Record<string, unknown>;
}

export interface IntelligenceQuerySuggestionTrackResponse {
  id: string;
  suggestionId?: string;
  selected?: boolean;
  executed?: boolean;
  saved?: boolean;
  convertedToSegment?: boolean;
  convertedToCampaign?: boolean;
  lastInteractionAt?: string;
  metadata?: Record<string, unknown>;
}

export interface IntelligenceQuerySuggestionsAnalyticsResponse {
  totals?: Record<string, unknown>;
  topProtocols?: Array<Record<string, unknown>>;
}

export interface IntelligenceGenerateSqlResponse {
  prompt?: string;
  sql?: string;
  explanation?: string;
  warnings?: string[];
  valid?: boolean;
  starterQuery?: IntelligenceQueryStarter | Record<string, unknown> | null;
  schema?: Record<string, unknown>;
  provider?: string;
  mode?: "fast" | "best" | string;
}

export interface IntelligenceQueryCacheListResponse {
  data: Array<Record<string, unknown>>;
  meta?: Record<string, unknown>;
}

export type IntelligenceQueryCacheDetailResponse = Record<string, unknown>;
