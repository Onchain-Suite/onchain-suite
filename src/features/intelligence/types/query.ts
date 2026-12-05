import type { ThinkingKind } from "../components/query/thinking-timeline";
import type { IntelligenceAgentStructuredResult } from "../intelligence.service";

export type StructuredResultRow = Record<string, unknown>;

export interface AgentFailureReport {
  message: string;
  /** Actionable explanation for known failure modes (config, quota, …). */
  guidance?: string;
  statusCode?: number;
  requestId?: string;
  conversationId?: string;
  prompt?: string;
  at: string;
}

/** Optional context folded into a failure report (the prompt that failed, etc). */
export interface AgentFailureContext {
  prompt?: string;
  conversationId?: string | null;
}

/** One known backend failure message and the guidance shown for it. */
export interface AgentFailureGuidanceRule {
  match: RegExp;
  guidance: string;
}

export interface StreamActivityEntry {
  id: string;
  label: string;
  detail?: string;
  tone: "default" | "success" | "warning" | "error";
  kind?: ThinkingKind;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachmentName?: string;
  kind?: "answer" | "question" | "error";
  rationale?: string;
  errorReport?: AgentFailureReport;
  confidence?: number;
  queryReady?: boolean;
  toolSteps?: Array<{
    toolName?: string;
    title?: string;
    description?: string;
  }>;
  mode?: string;
  conversationId?: string;
  queryId?: string;
  structuredResult?: IntelligenceAgentStructuredResult | null;
}

/** One suggested follow-up shown under an answer; clicking sends `prompt` as a new turn. */
export interface NextStep {
  label: string;
  prompt: string;
}

export type SuggestionSector =
  | "general"
  | "defi"
  | "nft"
  | "gaming"
  | "meme"
  | "dao"
  | "payments"
  | "infrastructure";
