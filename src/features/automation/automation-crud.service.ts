import { request } from "./automation-http";
import type {
  AutomationsCountsResponse,
  AutomationsCreateBody,
  AutomationsCreateResponse,
  AutomationsListParams,
  AutomationsMetricsResponse,
  AutomationsSearchParams,
  AutomationStatusUpdateBody,
  AutomationTimeSeriesPeriod,
  AutomationTimeSeriesResponse,
  DescribeAutomationResponse,
} from "./contracts";
import type { AutomationPresendGraph, PresendResult } from "@/presend";

export const automationCrudService = {
  listAutomations(
    params?: AutomationsListParams,
    orgId?: string,
    options?: { signal?: AbortSignal }
  ) {
    return request<
      | { items?: unknown[]; meta?: unknown }
      | { data?: unknown[]; meta?: unknown }
      | unknown[]
    >(
      { method: "GET", url: "/automations", params, signal: options?.signal },
      orgId
    );
  },

  searchAutomations(params?: AutomationsSearchParams, orgId?: string) {
    return request<{ items?: unknown[]; meta?: unknown } | unknown[]>(
      { method: "GET", url: "/automations/search", params },
      orgId
    );
  },

  getCounts(orgId?: string) {
    return request<AutomationsCountsResponse>(
      { method: "GET", url: "/automations/counts" },
      orgId
    );
  },

  getMetrics(orgId?: string) {
    return request<AutomationsMetricsResponse>(
      { method: "GET", url: "/automations/metrics" },
      orgId
    );
  },

  /** Org-wide daily enrolments + email engagement for the Stats tab trend. */
  getMetricsTimeSeries(
    period: AutomationTimeSeriesPeriod,
    options?: { signal?: AbortSignal },
    orgId?: string
  ) {
    return request<AutomationTimeSeriesResponse>(
      {
        method: "GET",
        url: "/automations/metrics/time-series",
        params: { period },
        signal: options?.signal,
      },
      orgId
    );
  },

  createAutomation(body: AutomationsCreateBody, orgId?: string) {
    return request<AutomationsCreateResponse>(
      { method: "POST", url: "/automations", data: body },
      orgId
    );
  },

  /**
   * Turn a natural-language description into a draft Loop (the step DSL). The
   * call is AI-backed and credit-gated, so it carries a longer timeout. The
   * caller feeds the returned `steps` into `buildProtocolAutomation`.
   */
  describeAutomation(prompt: string, orgId?: string) {
    return request<DescribeAutomationResponse>(
      {
        method: "POST",
        url: "/automations/describe",
        data: { prompt },
        timeout: 60_000,
      },
      orgId
    );
  },

  getAutomation(automationId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/${automationId}` },
      orgId
    );
  },

  updateAutomation(
    automationId: string,
    body: Record<string, unknown>,
    orgId?: string
  ) {
    return request<Record<string, unknown>>(
      { method: "PUT", url: `/automations/${automationId}`, data: body },
      orgId
    );
  },

  updateAutomationStatus(
    automationId: string,
    body: AutomationStatusUpdateBody,
    orgId?: string
  ) {
    return request<Record<string, unknown>>(
      { method: "PUT", url: `/automations/${automationId}/status`, data: body },
      orgId
    );
  },

  /**
   * Run the pre-send check without changing anything, on the graph the gated
   * route would check: `draft` for publish, `saved` for resuming / turning on
   * an existing graph. Same evaluator as the gate, so a clean result here
   * means the activation will not be refused for content (the call itself
   * still answers authoritatively).
   */
  getPresendCheck(
    automationId: string,
    graph: AutomationPresendGraph = "draft",
    orgId?: string
  ) {
    return request<PresendResult>(
      {
        method: "GET",
        url: `/automations/${automationId}/presend-check`,
        params: { graph },
      },
      orgId
    );
  },

  /**
   * Make the draft live. Gated by the pre-send check: 409
   * PRESEND_ACK_REQUIRED (resend with every warn code) or 422 PRESEND_BLOCKED.
   */
  publishAutomation(
    automationId: string,
    orgId?: string,
    acknowledgedWarnings?: string[]
  ) {
    return request<Record<string, unknown>>(
      {
        method: "POST",
        url: `/automations/${automationId}/publish`,
        ...(acknowledgedWarnings ? { data: { acknowledgedWarnings } } : {}),
      },
      orgId
    );
  },

  /**
   * Run a DeFi Health Factor (`defi_health_factor`) trigger NOW, ignoring its
   * 30-minute schedule. Editor+. This is the lending trigger (pool + threshold),
   * NOT the contact-score `health_threshold` trigger, which is a different type
   * ingested via `/automations/runtime/triggers/health-threshold`.
   *
   * `positionsRead` and `crossings` are both meaningful (docs/backend.md):
   * `positionsRead: 0` = nothing read (wrong pool/chain, or no contact has a
   * wallet); `positionsRead > 0, crossings: 0` = reading fine, nothing crossed
   * the threshold this run.
   */
  runHealthFactorNow(automationId: string, orgId?: string) {
    return request<
      {
        automationId?: string;
        positionsRead?: number;
        crossings?: number;
      } & Record<string, unknown>
    >(
      {
        method: "POST",
        url: `/automations/${automationId}/defi/health-factor/run`,
      },
      orgId
    );
  },

  duplicateAutomation(automationId: string, orgId?: string) {
    return request<{ automationId?: string } & Record<string, unknown>>(
      { method: "POST", url: `/automations/${automationId}/duplicate` },
      orgId
    );
  },

  deleteAutomation(automationId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "DELETE", url: `/automations/${automationId}` },
      orgId
    );
  },

  getLastEdited(automationId: string, orgId?: string) {
    return request<{ lastEditedAt?: string } & Record<string, unknown>>(
      { method: "GET", url: `/automations/${automationId}/last-edited` },
      orgId
    );
  },

  listTemplates(orgId?: string) {
    return request<{ items?: unknown[] } | unknown[]>(
      { method: "GET", url: "/automations/templates" },
      orgId
    );
  },

  getTemplate(templateId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/automations/templates/${templateId}` },
      orgId
    );
  },

  applyTemplate(templateId: string, orgId?: string) {
    return request<{ automationId?: string } & Record<string, unknown>>(
      {
        method: "POST",
        url: `/automations/templates/${templateId}/apply`,
      },
      orgId
    );
  },
};
