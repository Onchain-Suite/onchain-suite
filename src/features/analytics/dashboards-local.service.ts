import { getSelectedOrganizationId } from "@/lib/utils";

import type { DashboardsApi } from "./types/dashboards-api";
import { describeChart } from "./utils/chart-spec";
import { composeCharts } from "./utils/compose-charts";
import { publish, revoke } from "./utils/dashboard-links";
import {
  createDashboard,
  type DashboardsState,
  deleteDashboard,
  duplicateDashboard,
  parseState,
  summarize,
  updateDashboard,
  withBuiltIns,
} from "./utils/dashboards";

/* ---------------- in this browser ---------------- */

const storageKey = () =>
  `ons.analytics.dashboards.${getSelectedOrganizationId() ?? "default"}`;
const PUBLISHED_KEY = "ons.analytics.published";

function read(): DashboardsState {
  try {
    return parseState(window.localStorage.getItem(storageKey()));
  } catch {
    return parseState(null);
  }
}

function write(state: DashboardsState) {
  try {
    window.localStorage.setItem(storageKey(), JSON.stringify(state));
    // Links are looked up by token alone, from any workspace in this browser.
    const all = JSON.parse(
      window.localStorage.getItem(PUBLISHED_KEY) ?? "{}"
    ) as Record<string, string>;
    for (const l of state.links) all[l.token] = storageKey();
    window.localStorage.setItem(PUBLISHED_KEY, JSON.stringify(all));
  } catch {
    // Private mode or full storage: the change lasts for this page only.
  }
}

const must = <T>(v: T | null, what: string): T => {
  if (v === null) throw new Error(`${what} not found`);
  return v;
};

export const localDashboardsApi: DashboardsApi = {
  local: true,
  async list() {
    return withBuiltIns(read()).map(summarize);
  },
  async get(id) {
    return withBuiltIns(read()).find((d) => d.id === id) ?? null;
  },
  async create(body) {
    const r = createDashboard(read(), body.name);
    if (!body.charts?.length) {
      write(r.state);
      return r.dashboard;
    }
    const u = updateDashboard(r.state, r.dashboard.id, { charts: body.charts });
    write(u.state);
    return must(u.dashboard, "Dashboard");
  },
  async update(id, body) {
    const r = updateDashboard(read(), id, body);
    write(r.state);
    return must(r.dashboard, "Dashboard");
  },
  async duplicate(id) {
    const r = duplicateDashboard(read(), id);
    write(r.state);
    return must(r.dashboard, "Dashboard");
  },
  async remove(id) {
    write(deleteDashboard(read(), id));
  },
  async links(id) {
    return read().links.filter((l) => l.dashboardId === id);
  },
  async allLinks() {
    return read().links;
  },
  async publish(id, title) {
    // Local links carry no snapshot: they draw live, in this browser only.
    const r = publish(read(), id, title, window.location.origin);
    write(r.state);
    return r.link;
  },
  async revoke(token) {
    write(revoke(read(), token));
  },
  async published(token) {
    try {
      const index = JSON.parse(
        window.localStorage.getItem(PUBLISHED_KEY) ?? "{}"
      ) as Record<string, string>;
      const key = index[token];
      if (!key) return null;
      const state = parseState(window.localStorage.getItem(key));
      const link = state.links.find((l) => l.token === token);
      const dashboard =
        link && withBuiltIns(state).find((d) => d.id === link.dashboardId);
      if (!link || !dashboard) return null;
      return {
        title: link.title,
        workspaceName: null,
        period: dashboard.period,
        computedAt: null,
        charts: composeCharts(dashboard).map((spec) => ({
          spec,
          data: null,
          meta: describeChart(spec),
        })),
      };
    } catch {
      return null;
    }
  },
  async recordView() {
    // Local links are not shared beyond this browser; nothing to count.
  },
};
