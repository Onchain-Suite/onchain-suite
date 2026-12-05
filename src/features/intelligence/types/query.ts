import type { IconSvgElement } from "@hugeicons/react";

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

/** One tool call shown in the assistant's thinking timeline. */
export interface ChatToolStep {
  toolName?: string;
  title?: string;
  description?: string;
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
  toolSteps?: ChatToolStep[];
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

/** The protocol / chain / sector scope that narrows an agent run or SQL suggestions. */
export interface QueryScope {
  protocolName?: string;
  contractAddresses?: string[];
  chains: string[];
  /** First selected chain; sent as `chain` only when exactly one is selected. */
  primaryChain?: string;
  sector: SuggestionSector;
}

/** A file uploaded for the next chat turn. */
export interface ChatAttachment {
  id: string;
  name: string;
}

/** What a query result can be turned into. */
export type ConversionKind = "report" | "segment" | "campaign";

/** A created segment, shown in the confirmation dialog. */
export interface SegmentResult {
  segmentId: string;
  profileCount?: number;
  contactsCreated?: number;
}

/** One starter prompt on an empty chat. */
export interface StarterChip {
  title: string;
  kind: "on-chain" | "off-chain";
  icon: IconSvgElement;
  prompt: string;
}

/**
 * What a chat answer's "Use this result" actions need. Memoized where it is
 * built so memoized messages keep a stable reference between renders.
 */
export interface ConversionBindings {
  /** Points the shared mutations at this answer's result, then opens the naming dialog. */
  onConvert: (
    kind: ConversionKind,
    queryId: string | null,
    wallets: string[]
  ) => void;
  reportPending: boolean;
  segmentPending: boolean;
  campaignPending: boolean;
}

/** Column names picked from a structured answer's rows; null when absent. */
export interface StructuredColumns {
  holder: string | null;
  amount: string | null;
  share: string | null;
  asset: string | null;
  usdValue: string | null;
  chain: string | null;
  hash: string | null;
  from: string | null;
  to: string | null;
  time: string | null;
  transactionValue: string | null;
  transactionType: string | null;
  baseFee: string | null;
  standardFee: string | null;
  fastFee: string | null;
  slowFee: string | null;
}
