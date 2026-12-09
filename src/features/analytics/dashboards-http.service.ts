import { apiClient } from "@/lib/api-client";
import { getSelectedOrganizationId, isJsonObject } from "@/lib/utils";

import type {
  Dashboard,
  DashboardSummary,
  PublicDashboardWire,
  PublishedLink,
} from "./contracts";
import type { DashboardsApi } from "./types/dashboards-api";
import { describeChart } from "./utils/chart-spec";
import { viewSessionId } from "./utils/view-session";

/* ---------------- the draft API ---------------- */

const headers = () => {
  const org = getSelectedOrganizationId();
  return org ? { "x-org-id": org } : {};
};
const unwrap = <T>(body: unknown): T =>
  isJsonObject(body) && "data" in body ? (body.data as T) : (body as T);

export const httpDashboardsApi: DashboardsApi = {
  local: false,
  async list() {
    const r = await apiClient.get("/analytics/dashboards", {
      headers: headers(),
    });
    return unwrap<DashboardSummary[]>(r.data);
  },
  async get(id) {
    const r = await apiClient.get(
      `/analytics/dashboards/${encodeURIComponent(id)}`,
      { headers: headers() }
    );
    return unwrap<Dashboard>(r.data);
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
