import { describe, expect, it } from "vitest";

import {
  enrichmentStatusText,
  timeAgo,
  walletsAwaitingEnrichment,
} from "./enrichment-status-text";

const NOW = Date.parse("2026-12-04T12:00:00Z");

describe("enrichment status text", () => {
  it("never says 'just now' for a workspace that was never enriched", () => {
    const text = enrichmentStatusText(
      {
        enrichedWallets: 0,
        lastEnrichedAt: null,
        queue: null,
        pending: null,
        idle: false,
      },
      NOW
    );
    expect(text.line).toBe("Not enriched yet");
  });

  it("formats the age and count", () => {
    const text = enrichmentStatusText(
      {
        enrichedWallets: 12345,
        trackedWallets: 20000,
        lastEnrichedAt: "2026-12-04T09:00:00Z",
        queue: null,
        pending: 3,
        idle: false,
      },
      NOW
    );
    expect(text.line).toBe("Data enriched 3h ago · 12,345 wallets");
    expect(text.detail).toContain("12,345 of 20,000 tracked wallets enriched");
    expect(text.detail).toContain("7,655 wallets awaiting enrichment");
    // The shared queue's job count (every workspace) is not this workspace's.
    expect(text.detail).not.toMatch(/queued|all workspaces/);
  });

  it("awaiting is unknown, not zero, without a tracked count", () => {
    expect(
      walletsAwaitingEnrichment({
        enrichedWallets: 5,
        lastEnrichedAt: null,
        queue: null,
        pending: 900,
        idle: false,
      })
    ).toBeNull();
    expect(
      walletsAwaitingEnrichment({
        enrichedWallets: 5,
        trackedWallets: 3,
        lastEnrichedAt: null,
        queue: null,
        pending: 0,
        idle: true,
      })
    ).toBe(0);
  });

  it("returns null for missing or invalid times", () => {
    expect(timeAgo(null, NOW)).toBeNull();
    expect(timeAgo("not a date", NOW)).toBeNull();
    expect(timeAgo("2026-12-04T11:59:30Z", NOW)).toBe("just now");
    expect(timeAgo("2026-12-01T12:00:00Z", NOW)).toBe("3d ago");
  });
});
