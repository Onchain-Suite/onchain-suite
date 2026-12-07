import type {
  AudienceReport,
  EngagementBySegmentReport,
  HolderDistributionReport,
  RetentionCohortsReport,
} from "../contracts";
import { arr, count, obj, str } from "./normalize-readers";

/** Coercion for the report endpoints (cohorts, segments, holders, audience). */

export function toCohorts(raw: unknown): RetentionCohortsReport {
  return {
    cohorts: arr(obj(raw).cohorts).map((c) => {
      const o = obj(c);
      return {
        cohortWeek: str(o.cohortWeek),
        size: count(o.size),
        retained: arr(o.retained).map(count),
      };
    }),
  };
}

export function toSegmentEngagement(raw: unknown): EngagementBySegmentReport {
  return {
    rows: arr(obj(raw).rows).map((r) => {
      const o = obj(r);
      return {
        segmentId: str(o.segmentId),
        name: str(o.name) || "Untitled segment",
        sent: count(o.sent),
        openRate: count(o.openRate),
        clickRate: count(o.clickRate),
        pushViewRate: count(o.pushViewRate),
      };
    }),
  };
}

export function toHolderDistribution(raw: unknown): HolderDistributionReport {
  const o = obj(raw);
  const c = obj(o.concentration);
  return {
    buckets: arr(o.buckets).map((b) => ({
      range: str(obj(b).range),
      wallets: count(obj(b).wallets),
      pctSupply: count(obj(b).pctSupply),
    })),
    topHolders: arr(o.topHolders).map((h) => ({
      wallet: str(obj(h).wallet),
      balance: count(obj(h).balance),
      pctSupply: count(obj(h).pctSupply),
    })),
    concentration: { top10Pct: count(c.top10Pct), hhi: count(c.hhi) },
    totalHolders: count(o.totalHolders),
    totalSupply: count(o.totalSupply),
  };
}

export function toAudienceReport(raw: unknown): AudienceReport {
  const o = obj(raw);
  const t = obj(o.totals);
  return {
    totals: {
      contacts: count(t.contacts),
      pushReachable: count(t.pushReachable),
      emailReachable: count(t.emailReachable),
      walletOnly: count(t.walletOnly),
      bothChannels: count(t.bothChannels),
    },
    growthWeekly: arr(o.growthWeekly).map((g) => ({
      weekStart: str(obj(g).weekStart),
      newContacts: count(obj(g).newContacts),
    })),
    engagement30d: arr(o.engagement30d).map((e) => ({
      eventType: str(obj(e).eventType),
      count: count(obj(e).count),
    })),
    topSegments: arr(o.topSegments).map((s) => ({
      id: str(obj(s).id),
      name: str(obj(s).name),
      count: count(obj(s).count),
    })),
    updatedAt: str(o.updatedAt) || undefined,
  };
}
