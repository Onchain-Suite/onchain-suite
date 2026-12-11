import { isAxiosError } from "axios";

import { apiClient } from "@/lib/api-client";

import {
  orgHeaders as headers,
  unwrapEnvelope as unwrap,
} from "./analytics-http.service";
import type {
  Dashboard,
  DashboardList,
  PublicDashboardWire,
  PublishedLink,
} from "./contracts";
import type { DashboardsApi } from "./types/dashboards-api";
import { describeChart } from "./utils/chart-spec";
import { viewSessionId } from "./utils/view-session";

export type * from "./contracts/dashboards";
export type { DashboardsApi } from "./types/dashboards-api";

/**
 * Dashboards saved to the account: the built-in pages (free) and the custom
 * ones, with the plan's limit. Publishing and the public read live here too.
 */
export const dashboardsApi: DashboardsApi = {
  async list() {
    const r = await apiClient.get("/analytics/dashboards", {
      headers: headers(),
    });
    return unwrap<DashboardList>(r.data);
  },
  async get(id) {
    try {
      const r = await apiClient.get(
        `/analytics/dashboards/${encodeURIComponent(id)}`,
        { headers: headers() }
      );
      return unwrap<Dashboard>(r.data);
    } catch (e) {
      // An id that does not exist is "not found", not a failed request.
      if (isAxiosError(e) && e.response?.status === 404) return null;
      throw e;
    }
  },
  async create(body) {
    const r = await apiClient.post("/analytics/dashboards", body, {
      headers: headers(),
    });
    return unwrap<Dashboard>(r.data);
  },
  async update(id, body) {
    const r = await apiClient.patch(
      `/analytics/dashboards/${encodeURIComponent(id)}`,
      body,
      { headers: headers() }
    );
    return unwrap<Dashboard>(r.data);
  },
  async duplicate(id) {
    const r = await apiClient.post(
      `/analytics/dashboards/${encodeURIComponent(id)}/duplicate`,
      {},
      { headers: headers() }
    );
    return unwrap<Dashboard>(r.data);
  },
  async remove(id) {
    await apiClient.delete(`/analytics/dashboards/${encodeURIComponent(id)}`, {
      headers: headers(),
    });
  },
  async links(id) {
    const r = await apiClient.get(
      `/analytics/dashboards/${encodeURIComponent(id)}/links`,
      { headers: headers() }
    );
    return unwrap<PublishedLink[]>(r.data);
  },
  async allLinks() {
    const r = await apiClient.get("/analytics/links", { headers: headers() });
    return unwrap<PublishedLink[]>(r.data);
  },
  async publish(id, title, payload) {
    const r = await apiClient.post(
      `/analytics/dashboards/${encodeURIComponent(id)}/links`,
      { title, period: payload?.period, charts: payload?.charts ?? [] },
      { headers: headers() }
    );
    return unwrap<PublishedLink>(r.data);
  },
  async revoke(token) {
    await apiClient.delete(`/analytics/links/${encodeURIComponent(token)}`, {
      headers: headers(),
    });
  },
  async published(token) {
    // Public, unauthenticated read: the token is the only credential.
    const r = await apiClient.get(
      `/public/dashboards/${encodeURIComponent(token)}`
    );
    const body = unwrap<PublicDashboardWire>(r.data);
    return {
      title: body.title,
      workspaceName: body.workspaceName ?? null,
      period: body.period,
      computedAt: body.computedAt ?? null,
      charts: body.charts.map((c) => ({
        spec: c.spec,
        data: c.data,
        meta: describeChart(c.spec),
      })),
    };
  },
  async recordView(token) {
    // Fire-and-forget: a failed beacon never breaks the public page.
    try {
      await apiClient.post(
        `/public/dashboards/${encodeURIComponent(token)}/view`,
        { sessionId: viewSessionId() }
      );
    } catch {
      /* ignore */
    }
  },
};
