import { apiClient } from "@/lib/api-client";

import type {
  AssistantReply,
  IntelligenceAgentCallOptions,
  IntelligenceAgentCatalogResponse,
  IntelligenceAgentPlanResponse,
  IntelligenceAgentQueryBody,
  IntelligenceAgentQueryResponse,
  IntelligenceAgentReadResourceBody,
  IntelligenceAgentReadResourceResponse,
  IntelligenceAgentResourcesResponse,
  IntelligenceAgentRunBody,
  IntelligenceAgentRunResponse,
  IntelligenceAgentToolsResponse,
  IntelligenceAgentWalletDataBody,
  IntelligenceAssistantBody,
  IntelligenceBugReportBody,
  IntelligenceChatAttachment,
  IntelligenceQueryRunResponse,
  IntelligenceRequestOptions,
  IntelligenceRunToolBody,
  IntelligenceRunToolResponse,
  IntelligenceUploadSyncData,
} from "./contracts";
import { extractData, pickOrgId, request } from "./intelligence-http";

/** Intelligence API family: Cerebra assistant and agent tools/resources/plan calls. */
export const intelligenceAgentService = {
  /**
   * Upload a chat attachment to Azure via the shared storage endpoint and return
   * its file id. The agent later resolves that id server-side (ownership-checked)
   * and folds the extracted text into the prompt - the raw content never rides
   * the client request.
   */
  async uploadAttachment(
    file: File,
    orgId?: string
  ): Promise<IntelligenceChatAttachment> {
    const form = new FormData();
    form.append("file", file);
    form.append("folder", "chat-attachments");
    const resolvedOrgId = pickOrgId(orgId);
    // Content-Type must be UNSET so axios sets `multipart/form-data` with the
    // boundary; the client's default `application/json` would make the backend's
    // file parser see no file. (Passing the FormData through the shared `request`
    // helper inherited that JSON default, which is why uploads failed.)
    const res = await apiClient.post<unknown>("/storage/upload/sync", form, {
      headers: {
        "Content-Type": undefined,
        ...(resolvedOrgId ? { "x-org-id": resolvedOrgId } : {}),
        "x-onchain-silent-error": "1",
      },
    });
    const data = extractData<IntelligenceUploadSyncData>(res.data);
    const id = typeof data?.fileId === "string" ? data.fileId : "";
    if (!id) throw new Error("Upload failed");
    return { id, name: file.name };
  },

  /**
   * The Cerebra assistant: a prompt in, a natural-language answer out. Runs the
   * backend conversation agent (`POST /intelligence/query/agent/query`), which
   * routes the question through the live tool catalog over up to `maxSteps`
   * calls. The agent is slow by nature, so this call carries its own long
   * timeout + abort signal rather than the default; a conversationId threads
   * follow-ups within one session.
   */
  askAssistant(
    body: IntelligenceAssistantBody,
    opts?: IntelligenceRequestOptions
  ) {
    return request<AssistantReply>(
      {
        method: "POST",
        url: "/intelligence/query/agent/query",
        data: { ...body, maxSteps: 6 },
        timeout: 90_000,
        signal: opts?.signal,
      },
      opts?.orgId
    );
  },

  /**
   * Report a bug from the assistant panel. Files are uploaded first (reuse
   * `uploadAttachment`) and only their ids are sent; the backend emails the team
   * the note plus download links.
   */
  reportBug(body: IntelligenceBugReportBody, orgId?: string) {
    return request<{ ok: boolean }>(
      { method: "POST", url: "/support/bug-report", data: body },
      orgId
    );
  },

  runAgentWalletData(body: IntelligenceAgentWalletDataBody, orgId?: string) {
    return request<IntelligenceQueryRunResponse>(
      {
        method: "POST",
        url: "/intelligence/query/agent/wallet-data",
        data: body,
      },
      orgId
    );
  },

  queryAgent(
    body: IntelligenceAgentQueryBody,
    orgId?: string,
    options?: IntelligenceAgentCallOptions
  ) {
    return request<IntelligenceAgentQueryResponse>(
      {
        method: "POST",
        url: "/intelligence/query/agent/query",
        data: body,
        signal: options?.signal,
        // Hard ceiling so the agent can't spin forever with no response.
        timeout: options?.timeoutMs ?? 120_000,
      },
      orgId
    );
  },

  /**
   * Execute one intelligence tool directly (`POST /intelligence/tools/run`).
   * This is the deterministic confirm path for a `proposed_action`: pass the
   * tool and the approved args with `confirm: true`, and the shared, org-scoped
   * tool runs exactly what the human approved - no second LLM round trip. Read
   * tools run immediately; action tools without `confirm: true` come back as a
   * fresh proposal instead of executing.
   */
  runIntelligenceTool(body: IntelligenceRunToolBody, orgId?: string) {
    return request<IntelligenceRunToolResponse>(
      { method: "POST", url: "/intelligence/tools/run", data: body },
      orgId
    );
  },

  getAgentCatalog(orgId?: string) {
    return request<IntelligenceAgentCatalogResponse>(
      {
        method: "GET",
        url: "/intelligence/query/agent/catalog",
      },
      orgId
    );
  },

  getAgentTools(orgId?: string) {
    return request<IntelligenceAgentToolsResponse>(
      {
        method: "GET",
        url: "/intelligence/query/agent/tools",
      },
      orgId
    );
  },

  getAgentResources(orgId?: string) {
    return request<IntelligenceAgentResourcesResponse>(
      {
        method: "GET",
        url: "/intelligence/query/agent/resources",
      },
      orgId
    );
  },

  readAgentResource(body: IntelligenceAgentReadResourceBody, orgId?: string) {
    return request<IntelligenceAgentReadResourceResponse>(
      {
        method: "POST",
        url: "/intelligence/query/agent/resources/read",
        data: body,
      },
      orgId
    );
  },

  runAgentTool(body: IntelligenceAgentRunBody, orgId?: string) {
    return request<IntelligenceAgentRunResponse>(
      {
        method: "POST",
        url: "/intelligence/query/agent/tools/run",
        data: body,
      },
      orgId
    );
  },

  planAgent(
    body: IntelligenceAgentQueryBody,
    orgId?: string,
    options?: IntelligenceAgentCallOptions
  ) {
    return request<IntelligenceAgentPlanResponse>(
      {
        method: "POST",
        url: "/intelligence/query/agent/plan",
        data: body,
        signal: options?.signal,
        timeout: options?.timeoutMs ?? 60_000,
      },
      orgId
    );
  },
};
