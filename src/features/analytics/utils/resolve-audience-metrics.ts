import type { ChartData } from "../contracts";
import type { SourceData } from "../hooks/use-analytics-source";
import { bucketLabel, empty, retentionCurve, sumKnown } from "./metric-helpers";
import { num } from "./normalize-readers";

/** Audience measures: new contacts, reachability, lifecycle, cohort retention. */

export function newContactsByWeek(d: Partial<SourceData>): ChartData {
  const r = d.audienceReport;
  if (!r) return empty("week", "count", "Loading.");
  if (r.growthWeekly.length === 0)
    return empty("week", "count", "No contacts were added recently.");
  return {
    categoryKey: "week",
    rows: r.growthWeekly.map((g) => ({
      week: bucketLabel(g.weekStart, "week"),
      value: g.newContacts,
    })),
    series: [{ key: "value", label: "New contacts" }],
    unit: "count",
    total: sumKnown(r.growthWeekly.map((g) => g.newContacts)),
  };
}

export function reachability(d: Partial<SourceData>): ChartData {
  const r = d.audienceReport;
  if (!r) return empty("channel", "count", "Loading.");
  if (r.totals.contacts === 0)
    return empty("channel", "count", "No contacts yet.");
  const t = r.totals;
  return {
    categoryKey: "channel",
    rows: [
      { channel: "Email", value: t.emailReachable },
      { channel: "In-app push", value: t.pushReachable },
      { channel: "Both", value: t.bothChannels },
      { channel: "Wallet only", value: t.walletOnly },
    ],
    series: [{ key: "value", label: "Contacts" }],
    unit: "count",
    total: t.contacts,
  };
}

export function lifecycle(d: Partial<SourceData>): ChartData {
  const a = d.audience;
  if (!a) return empty("stage", "count", "Loading.");
  const rows = [
    { stage: "Active", value: num(a.activeCount) },
    { stage: "Cooling", value: num(a.coolingCount) },
    { stage: "Cold", value: num(a.coldCount) },
  ];
  if (rows.every((r) => r.value === 0))
    return empty(
      "stage",
      "count",
      "No contacts have an estimated LTV yet. Set a contract fee rate or revenue events in Settings to measure it."
    );
  return {
    categoryKey: "stage",
    rows,
    series: [{ key: "value", label: "Contacts" }],
    unit: "count",
    total: num(a.total) ?? sumKnown(rows.map((r) => r.value)),
  };
}

export function cohortRetention(d: Partial<SourceData>): ChartData {
  const c = d.cohorts;
  if (!c) return empty("week", "percent", "Loading.");
  const curve = retentionCurve(c.cohorts);
  if (curve.length === 0)
    return empty(
      "week",
      "percent",
      "No cohorts yet: contacts need a week to form one."
    );
  return {
    categoryKey: "week",
    rows: curve.map((v, k) => ({
      week: k === 0 ? "Joined" : `Week ${k}`,
      value: v,
    })),
    series: [{ key: "value", label: "Still active" }],
    unit: "percent",
    total: null,
  };
}
