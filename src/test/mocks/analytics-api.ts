import { AxiosError } from "axios";
import { vi } from "vitest";

import type {
  Catalog,
  CatalogItem,
  ChartData,
  ChartDataQuery,
  ChartSpec,
  Dashboard,
  DashboardList,
  DashboardSummary,
} from "@/analytics/contracts";

/*
 * An in-memory stand-in for the analytics server: dashboards with a plan limit,
 * the catalog, and chart data. Tests mock the two service modules with it, so
 * the screens under test run their real hooks and dialogs against it.
 */

const BUILT_IN = [
  { id: "overview", name: "Overview" },
  { id: "engagement", name: "Engagement" },
  { id: "conversions", name: "Conversions" },
  { id: "retention", name: "Retention" },
] as const;

const item = (over: Partial<CatalogItem> & Pick<CatalogItem, "id" | "label">) =>
  ({
    description: `${over.label}.`,
    group: "Reach",
    charts: ["line", "bar", "table"],
    periodic: true,
    requires: [],
    missing: [],
    ...over,
  }) as CatalogItem;

export const FAKE_CATALOG: Catalog = {
  items: [
    item({ id: "reach_over_time", label: "Wallets reached" }),
    item({
      id: "lifecycle",
      label: "Lifecycle stage",
      group: "Audience",
      charts: ["donut", "pie", "table"],
      requires: ["revenue_setup"],
      missing: ["revenue_setup"],
    }),
  ],
  limits: { maxCharts: 12, maxTables: 3, tableRows: 10 },
};

const DATA: ChartData = {
  categoryKey: "x",
  rows: [{ x: "a", v: 1 }],
  series: [{ key: "v", label: "V" }],
  unit: "count",
  total: 1,
};

interface Custom {
  id: string;
  name: string;
  charts: ChartSpec[];
  createdAt: string;
}

/** A 402 the way the server answers it past the plan's limit. */
export const limitError = () =>
  new AxiosError("limit", "ERR", undefined, undefined, {
    status: 402,
    data: { code: "PLAN_LIMIT_EXCEEDED", limitKey: "customDashboards" },
    statusText: "",
    headers: {},
    config: {} as never,
  });

interface CreateBody {
  name: string;
  charts?: ChartSpec[];
}

interface UpdateBody {
  name?: string;
  charts?: ChartSpec[];
}

const notFound = () =>
  new AxiosError("nf", "ERR", undefined, undefined, {
    status: 404,
    data: {},
    statusText: "",
    headers: {},
    config: {} as never,
  });

class FakeAnalytics {
  custom: Custom[] = [];
  builtIn: Record<string, ChartSpec[]> = {};
  limit = 1;
  private next = 1;

  reset(limit = 1) {
    this.custom = [];
    this.builtIn = {};
    this.limit = limit;
    this.next = 1;
    for (const fn of [
      ...Object.values(this.dashboardsApi),
      ...Object.values(this.analyticsChartsApi),
    ]) {
      (fn as ReturnType<typeof vi.fn>).mockClear();
    }
  }

  addCustom(name: string, charts: ChartSpec[] = []): string {
    const id = `d${this.next++}`;
    this.custom.push({
      id,
      name,
      charts,
      createdAt: `2026-12-${String(this.next).padStart(2, "0")}`,
    });
    return id;
  }

  private locked(index: number) {
    return this.limit >= 0 && index >= this.limit;
  }

  private summary(c: Custom, index: number): DashboardSummary {
    return {
      id: c.id,
      name: c.name,
      builtIn: false,
      chartCount: c.charts.length,
      createdAt: c.createdAt,
      updatedAt: c.createdAt,
      locked: this.locked(index),
    };
  }

  private full(c: Custom, index: number): Dashboard {
    return { ...this.summary(c, index), period: "30d", charts: c.charts };
  }

  dashboardsApi = {
    list: vi.fn(async (): Promise<DashboardList> => {
      const built = BUILT_IN.map((b): DashboardSummary => ({
        id: b.id,
        name: b.name,
        builtIn: true,
        chartCount: this.builtIn[b.id]?.length ?? 0,
        createdAt: null,
        updatedAt: null,
        locked: false,
      }));
      return {
        dashboards: [
          ...built,
          ...this.custom.map((c, i) => this.summary(c, i)),
        ],
        usage: { used: this.custom.length, limit: this.limit },
      };
    }),
    get: vi.fn(async (id: string): Promise<Dashboard | null> => {
      const b = BUILT_IN.find((x) => x.id === id);
      if (b) {
        const charts = this.builtIn[id] ?? [];
        return {
          id,
          name: b.name,
          builtIn: true,
          chartCount: charts.length,
          createdAt: null,
          updatedAt: null,
          locked: false,
          period: "30d",
          charts,
        };
      }
      const i = this.custom.findIndex((c) => c.id === id);
      const c = this.custom[i];
      return c ? this.full(c, i) : null;
    }),
    create: vi.fn(async (body: CreateBody): Promise<Dashboard> => {
      if (this.limit >= 0 && this.custom.length >= this.limit) {
        throw limitError();
      }
      const id = this.addCustom(body.name, body.charts ?? []);
      return (await this.dashboardsApi.get(id)) as Dashboard;
    }),
    update: vi.fn(async (id: string, body: UpdateBody): Promise<Dashboard> => {
      if (id in this.builtIn || BUILT_IN.some((b) => b.id === id)) {
        if (body.charts) this.builtIn[id] = body.charts;
      } else {
        const c = this.custom.find((x) => x.id === id);
        if (!c) throw notFound();
        if (body.name) c.name = body.name;
        if (body.charts) c.charts = body.charts;
      }
      return (await this.dashboardsApi.get(id)) as Dashboard;
    }),
    duplicate: vi.fn(async (id: string): Promise<Dashboard> => {
      const src = this.custom.find((c) => c.id === id);
      if (!src) throw notFound();
      if (this.limit >= 0 && this.custom.length >= this.limit)
        throw limitError();
      const copy = this.addCustom(`${src.name} copy`, src.charts);
      return (await this.dashboardsApi.get(copy)) as Dashboard;
    }),
    remove: vi.fn(async (id: string): Promise<void> => {
      this.custom = this.custom.filter((c) => c.id !== id);
    }),
    links: vi.fn(async () => []),
    allLinks: vi.fn(async () => []),
    publish: vi.fn(),
    revoke: vi.fn(),
    published: vi.fn(async () => null),
    recordView: vi.fn(async () => undefined),
  };

  analyticsChartsApi = {
    catalog: vi.fn(async () => FAKE_CATALOG),
    chartData: vi.fn(async (period: string, charts: ChartDataQuery[]) => ({
      period,
      computedAt: "2026-12-11T00:00:00Z",
      charts: charts.map((c) => ({ id: c.id, metric: c.metric, data: DATA })),
    })),
  };
}

export const fakeAnalytics = new FakeAnalytics();
