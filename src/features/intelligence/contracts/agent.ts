/**
 * Backend contracts for the intelligence agent, assistant, tools and protocol
 * registry request shapes (`docs/backend.md` intelligence section). Types only.
 */

/** A contract the agent is pointed at. */
export interface IntelligenceContractRef {
  chain?: string;
  address: string;
  label?: string;
}

/** Body of `POST /intelligence/query/agent/query` from the lightweight assistant. */
export interface IntelligenceAssistantBody {
  prompt: string;
  conversationId?: string;
  attachmentFileId?: string;
}

/** Body of `POST /support/bug-report`. */
export interface IntelligenceBugReportBody {
  message: string;
  attachmentFileIds?: string[];
}

/** Query of `GET /intelligence/query/protocols`. */
export interface IntelligenceProtocolListParams {
  search?: string;
  sector?: string;
  chain?: string;
}

/** Body of the protocol registry upsert. */
export interface IntelligenceProtocolUpsertBody {
  name: string;
  sector: string;
  chain?: string;
  contractAddresses?: string[];
  aliases?: string[];
  metadata?: Record<string, unknown>;
}

/** Body of `POST /intelligence/tools/run`. */
export interface IntelligenceRunToolBody {
  tool: string;
  args?: Record<string, unknown>;
}
