import { describe, expect, it } from "vitest";

import {
  deriveEmailStats,
  deriveIntelligenceSegments,
  deriveOnchainSummary,
  deriveProfileAttributes,
  formatTransactionAmount,
  transactionDirection,
} from "./profile-detail-derive";
import type {
  AudienceProfile,
  AudienceProfileEmailEvent,
  AudienceProfileTransaction,
} from "@/audience/audience.service";

const email = (
  status: string,
  extra: Partial<AudienceProfileEmailEvent> = {}
): AudienceProfileEmailEvent => ({
  id: status,
  campaignId: "c",
  subject: "s",
  status,
  sentAt: "2026-01-01",
  ...extra,
});

const tx = (
  extra: Partial<AudienceProfileTransaction>
): AudienceProfileTransaction => ({
  hash: "0x1",
  from: "0xA",
  to: "0xB",
  value: "1",
  blockNumber: 1,
  blockTimestamp: "2026-01-01",
  ...extra,
});

describe("deriveIntelligenceSegments", () => {
  it("prefers root segments, then attributes, filtering non-strings", () => {
    expect(
      deriveIntelligenceSegments({
        id: "1",
        intelligenceSegments: ["a", 2],
        attributes: { intelligenceSegments: ["b"] },
      } as AudienceProfile)
    ).toEqual(["a"]);
    expect(
      deriveIntelligenceSegments({
        id: "1",
        attributes: { intelligenceSegments: ["b"] },
      })
    ).toEqual(["b"]);
    expect(deriveIntelligenceSegments(undefined)).toEqual([]);
  });
});

describe("deriveProfileAttributes", () => {
  it("returns entries only for plain objects", () => {
    expect(deriveProfileAttributes({ id: "1", attributes: { a: 1 } })).toEqual([
      ["a", 1],
    ]);
    expect(deriveProfileAttributes(undefined)).toEqual([]);
  });
});

describe("deriveEmailStats", () => {
  it("uses server rates when both are numbers", () => {
    expect(
      deriveEmailStats(
        { id: "1", emailStats: { openRate: 40, clickRate: 10 } },
        []
      )
    ).toEqual({ openRate: 40, clickRate: 10 });
  });

  it("computes rates from emails to one decimal", () => {
    const stats = deriveEmailStats({ id: "1" }, [
      email("sent"),
      email("opened"),
      email("sent", { clickedAt: "x", openedAt: "x" }),
    ]);
    expect(stats).toEqual({ openRate: 66.7, clickRate: 33.3 });
  });

  it("is unknown (null), not 0%, with no emails", () => {
    expect(deriveEmailStats(undefined, undefined)).toEqual({
      openRate: null,
      clickRate: null,
    });
  });
});

describe("deriveOnchainSummary", () => {
  it("prefers dapp stats", () => {
    expect(
      deriveOnchainSummary(
        undefined,
        { transactions_count: 3, total_volume_usd: 9, active_days: 1 },
        []
      )
    ).toEqual({ totalTxns: 3, totalVolumeUsd: 9 });
  });

  it("falls back to profile summary then transactions", () => {
    expect(
      deriveOnchainSummary(
        { id: "1", onchainSummary: { totalTxns: 5, totalVolumeUsd: 7 } },
        undefined,
        []
      )
    ).toEqual({ totalTxns: 5, totalVolumeUsd: 7 });
    expect(
      deriveOnchainSummary(undefined, undefined, [
        tx({ valueUsd: 2 }),
        tx({ valueUsd: 3 }),
        tx({}),
      ])
    ).toEqual({ totalTxns: 3, totalVolumeUsd: 5 });
  });

  it("is unknown (null) when no source carries the figures", () => {
    expect(deriveOnchainSummary(undefined, undefined, undefined)).toEqual({
      totalTxns: null,
      totalVolumeUsd: null,
    });
    expect(
      deriveOnchainSummary(undefined, undefined, [tx({}), tx({})])
    ).toEqual({ totalTxns: 2, totalVolumeUsd: null });
  });
});

describe("transactionDirection", () => {
  it("compares case-insensitively and needs a wallet", () => {
    expect(transactionDirection(tx({ from: "0xa" }), "0xA")).toBe("out");
    expect(transactionDirection(tx({ to: "0xB" }), "0xb")).toBe("in");
    expect(transactionDirection(tx({}), "0xZ")).toBeNull();
    expect(transactionDirection(tx({}), "")).toBeNull();
  });
});

describe("formatTransactionAmount", () => {
  it("joins value and asset or shows a dash", () => {
    expect(formatTransactionAmount({ value: "1", asset: "ETH" })).toBe("1 ETH");
    expect(formatTransactionAmount({ value: "", asset: undefined })).toBe("-");
  });
});
