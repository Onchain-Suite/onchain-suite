import { describe, expect, it } from "vitest";

import type { SourceData } from "../hooks/use-analytics-source";
import { retentionCurve, sumKnown } from "./metric-helpers";
import { toPushDelivery } from "./normalize";
import { count } from "./normalize-readers";
import { toAudienceReport, toCohorts } from "./normalize-reports";
import { resolveMetric } from "./resolve-metric";

/*
 * Data integrity (CLAUDE.md directive 6): a figure the API did not send stays
 * unknown all the way to the screen. It is never drawn or summed as 0.
 */

describe("readers", () => {
  it("keeps a missing count unknown and a real zero as zero", () => {
    expect(count(undefined)).toBeNull();
    expect(count("n/a")).toBeNull();
    expect(count(0)).toBe(0);
    expect(count("12")).toBe(12);
  });

  it("carries unknown counts through the report normalizers", () => {
    expect(
      toCohorts({ cohorts: [{ cohortWeek: "w", retained: [1] }] })
    ).toEqual({ cohorts: [{ cohortWeek: "w", size: null, retained: [1] }] });
    const push = toPushDelivery({ funnel: { delivered: 5 } }, "30d");
    expect(push.funnel.delivered).toBe(5);
    expect(push.funnel.queued).toBeNull();
    expect(toAudienceReport({}).totals.contacts).toBeNull();
  });
});

describe("sumKnown", () => {
  it("is unknown when any part is", () => {
    expect(sumKnown([1, 2, 3])).toBe(6);
    expect(sumKnown([1, null])).toBeNull();
    expect(sumKnown([])).toBe(0);
  });
});

describe("retentionCurve", () => {
  it("leaves out a cohort whose size or week is unknown", () => {
    expect(
      retentionCurve([
        { size: 100, retained: [100, 50] },
        { size: null, retained: [10, 10] },
        { size: 100, retained: [100, null] },
      ])
    ).toEqual([100, 50]);
  });
});

describe("resolvers", () => {
  it("draws an unknown reach as a gap, not a zero", () => {
    const d = {
      timeseries: {
        grain: "day",
        series: [
          { start: "2026-12-01", reach: 4 },
          { start: "2026-12-02", reach: null },
        ],
      },
    } as unknown as Partial<SourceData>;
    expect(
      resolveMetric("reach_over_time", d).rows.map((r) => r.reach)
    ).toEqual([4, null]);
  });

  it("does not total channels when one channel's sends are unknown", () => {
    const d = {
      campaigns: { email: { sent: 10 }, inapp: {} },
    } as unknown as Partial<SourceData>;
    const data = resolveMetric("messages_by_channel", d);
    expect(data.rows.map((r) => r.sent)).toEqual([10, null]);
    expect(data.total).toBeNull();
    expect(data.emptyReason).toBeUndefined();
  });

  it("keeps lifecycle stages unknown and leaves the total unknown", () => {
    const d = {
      audience: { activeCount: 3, coolingCount: null, coldCount: 1 },
    } as unknown as Partial<SourceData>;
    const data = resolveMetric("lifecycle", d);
    expect(data.rows.map((r) => r.value)).toEqual([3, null, 1]);
    expect(data.total).toBeNull();
  });

  it("never says nothing was delivered when the counts are missing", () => {
    const missing = { campaigns: { email: { openRate: 40 } } };
    const zero = {
      campaigns: { email: { delivered: 0 }, inapp: { delivered: 0 } },
    };
    expect(
      resolveMetric(
        "engagement_rates",
        missing as unknown as Partial<SourceData>
      ).emptyReason
    ).toBeUndefined();
    expect(
      resolveMetric("engagement_rates", zero as unknown as Partial<SourceData>)
        .emptyReason
    ).toBe("Nothing was delivered in this period.");
  });

  it("leaves a channel's rates unknown when it delivered nothing", () => {
    const d = {
      campaigns: {
        email: {
          delivered: 300,
          openRate: 43.3,
          clickRate: 11.3,
          unsubscribeRate: 2,
        },
        inapp: { delivered: 0, viewRate: 0, clickRate: 0 },
      },
    } as unknown as Partial<SourceData>;
    const { rows } = resolveMetric("engagement_rates", d);
    const by = Object.fromEntries(rows.map((r) => [r.metric, r.value]));
    expect(by["Email open rate"]).toBe(43.3);
    expect(by["Push view rate"]).toBeNull();
    expect(by["Push click rate"]).toBeNull();
  });
});
