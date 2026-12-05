import type {
  IntelligenceReportsListResponse,
  IntelligenceSearchParams,
} from "./contracts";
import { request } from "./intelligence-http";

/** Intelligence API family: saved reports calls. */
export const intelligenceReportsService = {
  listReports(params?: IntelligenceSearchParams, orgId?: string) {
    return request<
      IntelligenceReportsListResponse | { items?: unknown[] } | unknown[]
    >({ method: "GET", url: "/intelligence/reports", params }, orgId);
  },

  getReport(reportId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: `/intelligence/reports/${reportId}` },
      orgId
    );
  },

  getReportsMetrics(orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: "/intelligence/reports/metrics" },
      orgId
    );
  },

  getReportsSummary(orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: "/intelligence/reports/summary" },
      orgId
    );
  },

  getReportsFilters(orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "GET", url: "/intelligence/reports/filters" },
      orgId
    );
  },

  refreshReport(reportId: string, orgId?: string) {
    return request<Record<string, unknown>>(
      { method: "POST", url: `/intelligence/reports/${reportId}/refresh` },
      orgId
    );
  },
};
