import type {
  AnalyticsPeriod,
  OrgAnalyticsOverview,
  OrgAnalyticsTimeseries,
  OrgAttribution,
  OrgOnchainActivity,
  OrgPushDelivery,
} from "../contracts";
import {
  arr,
  count,
  kpi,
  notes,
  num,
  obj,
  period,
  str,
} from "./normalize-readers";

/*
 * Coercion for analytics responses, so a missing or malformed field becomes
 * an honest `null` or empty list instead of a crash or a fake zero. Pure.
 */

export function toOverview(
  raw: unknown,
  fallback: AnalyticsPeriod
): OrgAnalyticsOverview {
  const o = obj(raw);
  const k = obj(o.kpis);
  const w = obj(o.window);
  return {
    period: period(o.period, fallback),
    window: { start: str(w.start), end: str(w.end) },
    kpis: {
      walletsReached: kpi(k.walletsReached),
      emailOpenRate: kpi(k.emailOpenRate),
      pushViewRate: kpi(k.pushViewRate),
      activeWallets: kpi(k.activeWallets),
      onChainConversions: kpi(k.onChainConversions),
    },
    meta: { notes: notes(o.meta) },
  };
}

export function toTimeseries(
  raw: unknown,
  fallback: AnalyticsPeriod
): OrgAnalyticsTimeseries {
  const o = obj(raw);
  return {
    period: period(o.period, fallback),
    grain: o.grain === "week" ? "week" : "day",
    metrics: arr(o.metrics).filter(
      (m): m is "reach" | "conversions" => m === "reach" || m === "conversions"
    ),
    series: arr(o.series).map((b) => {
      const p = obj(b);
      return {
        bucket: str(p.bucket),
        start: str(p.start),
        end: str(p.end),
        ...(p.reach !== undefined ? { reach: count(p.reach) } : {}),
        ...(p.conversions !== undefined
          ? { conversions: num(p.conversions) }
          : {}),
      };
    }),
    meta: { notes: notes(o.meta) },
  };
}

export function toPushDelivery(
  raw: unknown,
  fallback: AnalyticsPeriod
): OrgPushDelivery {
  const o = obj(raw);
  const f = obj(o.funnel);
  const r = obj(o.rates);
  return {
    period: period(o.period, fallback),
    funnel: {
      queued: count(f.queued),
      delivered: count(f.delivered),
      viewed: count(f.viewed),
      clicked: count(f.clicked),
      stillPending: count(f.stillPending),
      expiredUnseen: count(f.expiredUnseen),
      medianTimeToView: num(f.medianTimeToView),
    },
    rates: {
      deliveryRate: num(r.deliveryRate),
      viewRate: num(r.viewRate),
      clickRate: num(r.clickRate),
    },
    meta: { notes: notes(o.meta) },
  };
}

export function toOnchain(
  raw: unknown,
  fallback: AnalyticsPeriod
): OrgOnchainActivity {
  const o = obj(raw);
  const c = obj(o.onchain);
  return {
    period: period(o.period, fallback),
    onchain: {
      newHolders: count(c.newHolders),
      newHoldersChangePct: num(c.newHoldersChangePct),
      swaps: num(c.swaps),
      postMessageConversions: num(c.postMessageConversions),
      retention30d: num(c.retention30d),
    },
    meta: { notes: notes(o.meta) },
  };
}

export function toAttribution(
  raw: unknown,
  fallback: AnalyticsPeriod
): OrgAttribution {
  const o = obj(raw);
  const a = obj(o.attributed);
  return {
    period: period(o.period, fallback),
    windowHours: num(o.windowHours) ?? 72,
    conversionEvents: arr(o.conversionEvents).filter(
      (e): e is string => typeof e === "string"
    ),
    attributed: {
      conversions: num(a.conversions),
      wallets: num(a.wallets),
      byEvent: arr(a.byEvent)
        .map((e) => ({ event: str(obj(e).event), count: count(obj(e).count) }))
        .filter((e) => e.event),
    },
    meta: { notes: notes(o.meta) },
  };
}
