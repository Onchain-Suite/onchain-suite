import type { ChartData } from "../contracts";
import type { SourceData } from "../hooks/use-analytics-source";
import {
  empty,
  NO_CONVERSIONS,
  pct,
  type Row,
  sumKnown,
} from "./metric-helpers";
import { num } from "./normalize-readers";

/** Engagement measures: sends by channel, rates, push funnel, segments, conversions by event. */

export function messagesByChannel(d: Partial<SourceData>): ChartData {
  const c = d.campaigns;
  if (!c) return empty("channel", "count", "Loading.");
  const email = num(c.email?.sent);
  const inapp = num(c.inapp?.sent);
  const rows: Row[] = [
    { channel: "Email", sent: email },
    { channel: "In-app push", sent: inapp },
  ];
  return {
    categoryKey: "channel",
    rows,
    series: [{ key: "sent", label: "Sent" }],
    unit: "count",
    total: c.totals?.messagesSent ?? sumKnown([email, inapp]),
    ...(email === 0 && inapp === 0
      ? { emptyReason: "Nothing was sent in this period." }
      : {}),
  };
}

export function engagementRates(d: Partial<SourceData>): ChartData {
  const c = d.campaigns;
  if (!c) return empty("metric", "percent", "Loading.");
  const e = c.email ?? {};
  const p = c.inapp ?? {};
  // Only a known zero on both channels means nothing was delivered.
  if (num(e.delivered) === 0 && num(p.delivered) === 0)
    return empty("metric", "percent", "Nothing was delivered in this period.");
  // A rate over a channel that delivered nothing is unknown, not 0%.
  const email = (num(e.delivered) ?? 0) > 0;
  const push = (num(p.delivered) ?? 0) > 0;
  const rate = (known: boolean, v: unknown) =>
    known && typeof v === "number" ? v : null;
  const rows: Row[] = [
    {
      metric: "Email open rate",
      value: rate(email, e.openRateOfDelivered ?? e.openRate),
    },
    { metric: "Push view rate", value: rate(push, p.viewRate) },
    {
      metric: "Email click rate",
      value: rate(email, e.clickRateOfDelivered ?? e.clickRate),
    },
    { metric: "Push click rate", value: rate(push, p.clickRate) },
    { metric: "Unsubscribe rate", value: rate(email, e.unsubscribeRate) },
  ];
  return {
    categoryKey: "metric",
    rows,
    series: [{ key: "value", label: "% of delivered" }],
    unit: "percent",
    total: null,
  };
}

export function pushFunnel(d: Partial<SourceData>): ChartData {
  const f = d.push?.funnel;
  if (!f) return empty("stage", "count", "Loading.");
  if (f.queued === 0 && f.delivered === 0)
    return empty("stage", "count", "No in-app push was sent in this period.");
  return {
    categoryKey: "stage",
    rows: [
      { stage: "Queued", value: f.queued },
      { stage: "Delivered", value: f.delivered },
      { stage: "Viewed", value: f.viewed },
      { stage: "Clicked", value: f.clicked },
    ],
    series: [{ key: "value", label: "Pushes" }],
    unit: "count",
    total: f.delivered,
  };
}

export function segmentEngagement(d: Partial<SourceData>): ChartData {
  const s = d.segments;
  if (!s) return empty("segment", "percent", "Loading.");
  const rows = s.rows.filter((r) => r.sent !== null && r.sent > 0);
  if (rows.length === 0)
    return empty("segment", "percent", "No segment has been emailed yet.");
  return {
    categoryKey: "segment",
    rows: rows.slice(0, 12).map((r) => ({
      segment: r.name,
      open: pct(r.openRate),
      click: pct(r.clickRate),
    })),
    series: [
      { key: "open", label: "Open rate" },
      { key: "click", label: "Click rate" },
    ],
    unit: "percent",
    total: null,
  };
}

export function conversionsByEvent(d: Partial<SourceData>): ChartData {
  const a = d.attribution;
  if (!a) return empty("event", "count", "Loading.");
  if (a.conversionEvents.length === 0)
    return empty("event", "count", NO_CONVERSIONS);
  if (a.attributed.byEvent.length === 0) {
    return empty(
      "event",
      "count",
      "No conversion followed a message within the window yet."
    );
  }
  return {
    categoryKey: "event",
    rows: a.attributed.byEvent.map((e) => ({
      event: e.event,
      value: e.count,
    })),
    series: [{ key: "value", label: "Conversions" }],
    unit: "count",
    total: a.attributed.conversions,
  };
}
