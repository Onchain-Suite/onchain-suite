import type { BuiltInDashboardId, ChartSpec } from "../contracts";
import { metricDef, METRICS } from "../data/metric-catalog";
import { isBuiltIn, makeId } from "./dashboards";

/** Where dashboards were saved in this browser before they lived on the server. */
export const legacyStorageKey = (orgId: string) =>
  `ons.analytics.dashboards.${orgId || "default"}`;

/** Set once a workspace's browser dashboards have been moved (or skipped). */
export const importedFlagKey = (orgId: string) =>
  `ons.analytics.imported.${orgId || "default"}`;

export interface ImportedDashboard {
  name: string;
  charts: ChartSpec[];
}

export interface ImportedBuiltIn {
  id: BuiltInDashboardId;
  charts: ChartSpec[];
}

export interface ImportPlan {
  custom: ImportedDashboard[];
  builtIn: ImportedBuiltIn[];
  /** Custom dashboards left in the browser because the plan has no room. */
  skipped: number;
}

const MAX_CHARTS = 12;
const MAX_TABLES = 3;
const NAME_MAX = 80;

const KNOWN = new Set<string>(METRICS.map((m) => m.id));

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};

/** Keeps the charts the server would accept: known data, a suited chart type. */
function cleanCharts(raw: unknown): ChartSpec[] {
  const out: ChartSpec[] = [];
  let tables = 0;
  for (const item of Array.isArray(raw) ? raw : []) {
    const o = obj(item);
    if (typeof o.metric !== "string" || !KNOWN.has(o.metric)) continue;
    const def = metricDef(o.metric as ChartSpec["metric"]);
    const chart = def.charts.includes(o.chart as ChartSpec["chart"])
      ? (o.chart as ChartSpec["chart"])
      : (def.charts[0] ?? "bar");
    if (chart === "table" && tables >= MAX_TABLES) continue;
    if (out.length >= MAX_CHARTS) break;
    if (chart === "table") tables += 1;
    const title = typeof o.title === "string" ? o.title.trim() : "";
    out.push({
      id: makeId("c"),
      title: (title || def.label).slice(0, NAME_MAX),
      metric: def.id,
      chart,
      span: 1,
    });
  }
  return out;
}

/**
 * What to move from the old in-browser store to the account: custom dashboards
 * (oldest first, as many as the plan has room for) and the charts added to
 * built-in pages. Pure; the caller decides when to run it.
 */
export function planLocalImport(
  raw: string | null,
  limit: number,
  alreadyCustom: number
): ImportPlan {
  const empty: ImportPlan = { custom: [], builtIn: [], skipped: 0 };
  if (!raw) return empty;
  let list: unknown[];
  try {
    const parsed = obj(JSON.parse(raw)).dashboards;
    list = Array.isArray(parsed) ? parsed : [];
  } catch {
    return empty;
  }
  const rows = list.map(obj);
  const builtIn = rows.flatMap((d) => {
    const id = typeof d.id === "string" ? d.id : "";
    const charts = isBuiltIn(id) ? cleanCharts(d.charts) : [];
    return isBuiltIn(id) && charts.length > 0 ? [{ id, charts }] : [];
  });
  const customRows = rows
    .filter((d) => typeof d.id === "string" && !isBuiltIn(d.id as string))
    .filter((d) => typeof d.name === "string" && d.name.trim())
    .sort((a, b) =>
      String(a.createdAt ?? "").localeCompare(String(b.createdAt ?? ""))
    );
  const room =
    limit < 0 ? customRows.length : Math.max(0, limit - alreadyCustom);
  return {
    builtIn,
    custom: customRows.slice(0, room).map((d) => ({
      name: String(d.name).trim().slice(0, NAME_MAX),
      charts: cleanCharts(d.charts),
    })),
    skipped: Math.max(0, customRows.length - room),
  };
}
