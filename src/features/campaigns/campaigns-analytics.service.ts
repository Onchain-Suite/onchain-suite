import { request } from "./campaigns-request";
import type {
  CampaignAnalytics,
  CampaignAnalyticsOverview,
  CampaignAnalyticsPeriod,
  CampaignAnalyticsSummary,
  CampaignTimeSeriesResponse,
} from "./contracts";

export const campaignsAnalyticsService = {
  /** Per-campaign engagement funnel (GET /campaigns/{id}/analytics). */
  getAnalytics(id: string, orgId?: string) {
    return request<CampaignAnalytics>(
      { method: "GET", url: `/campaigns/${id}/analytics` },
      orgId
    );
  },

  /**
   * Org-wide per-channel funnels + monthly message allowance
   * (GET /campaigns/analytics/overview?days=, 1–90, default 30).
   */
  getAnalyticsOverview(days = 30, orgId?: string) {
    return request<CampaignAnalyticsOverview>(
      {
        method: "GET",
        url: "/campaigns/analytics/overview",
        params: { days },
      },
      orgId
    );
  },

  /**
   * Org-wide campaign recipients + email engagement per day
   * (GET /campaigns/analytics/time-series?period=7days|30days|90days).
   */
  getAnalyticsTimeSeries(
    period: CampaignAnalyticsPeriod = "30days",
    orgId?: string,
    opts?: { signal?: AbortSignal }
  ) {
    return request<CampaignTimeSeriesResponse>(
      {
        method: "GET",
        url: "/campaigns/analytics/time-series",
        params: { period },
        signal: opts?.signal,
      },
      orgId
    );
  },

  /**
   * Per-campaign recipients + engagement, org totals, and the completion vs
   * still-running split (GET /campaigns/analytics/summary).
   */
  getAnalyticsSummary(orgId?: string, opts?: { signal?: AbortSignal }) {
    return request<CampaignAnalyticsSummary>(
      {
        method: "GET",
        url: "/campaigns/analytics/summary",
        signal: opts?.signal,
      },
      orgId
    );
  },
};
