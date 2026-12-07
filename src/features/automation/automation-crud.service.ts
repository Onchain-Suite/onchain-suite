import { request } from "./automation-http";
import { automationLifecycleService } from "./automation-lifecycle.service";
import type {
  AutomationsCountsResponse,
  AutomationsCreateBody,
  AutomationsCreateResponse,
  AutomationsListParams,
  AutomationsMetricsResponse,
  AutomationsSearchParams,
  AutomationTimeSeriesPeriod,
  AutomationTimeSeriesResponse,
  DescribeAutomationResponse,
} from "./contracts";

export const automationCrudService = {
  ...automationLifecycleService,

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
