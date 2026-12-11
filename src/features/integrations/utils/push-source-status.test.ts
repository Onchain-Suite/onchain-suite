import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PushSourceStatus } from "../contracts";
import { PUSH_INGEST } from "../data/push-sources";
import {
  catalogIdForPushKey,
  isWaitingForPush,
  pushDeliveryLine,
  pushStatusFor,
  pushStatusKeyFor,
  pushTestLine,
  receivingPushSources,
  toPushSourceStatus,
  toPushSourceStatuses,
} from "./push-source-status";

const status = (over: Partial<PushSourceStatus> = {}): PushSourceStatus => ({
  source: "zapier",
  lastDeliveryAt: null,
  deliveryCount: 0,
  lastReceived: 0,
  lastAccepted: 0,
  lastSkipped: 0,
  lastTestAt: null,
  lastTestReceived: 0,
  lastTestAccepted: 0,
  lastTestSkipped: 0,
  ...over,
});

describe("push status keys", () => {
  it("maps the inbound webhook to the backend's path segment", () => {
    expect(pushStatusKeyFor("webhook-in")).toBe("webhook");
    expect(catalogIdForPushKey("webhook")).toBe("webhook-in");
  });

  it("covers every push source but the indexer, both ways", () => {
    for (const id of Object.keys(PUSH_INGEST)) {
      const key = pushStatusKeyFor(id);
      if (id === "indexer") {
        expect(key).toBeNull();
        continue;
      }
      expect(key).not.toBeNull();
      expect(catalogIdForPushKey(key as string)).toBe(id);
    }
  });

  it("has no key for anything else", () => {
    expect(pushStatusKeyFor("privy")).toBeNull();
    expect(catalogIdForPushKey("indexer")).toBeNull();
  });
});

describe("toPushSourceStatuses", () => {
  it("reads well-formed entries and drops unknown sources", () => {
    const list = toPushSourceStatuses([
      {
        source: "webhook",
        lastDeliveryAt: "2026-12-11T11:55:00Z",
        deliveryCount: 1240,
        lastReceived: 12,
        lastAccepted: 12,
        lastSkipped: 0,
        lastTestAt: null,
        lastTestReceived: 0,
        lastTestAccepted: 0,
        lastTestSkipped: 0,
      },
      { source: "nope", deliveryCount: 3 },
      "junk",
    ]);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ source: "webhook", deliveryCount: 1240 });
  });

  it("treats missing or bad numbers as zero and blank times as null", () => {
    expect(
      toPushSourceStatus({
        source: "make",
        lastDeliveryAt: " ",
        deliveryCount: "x",
        lastReceived: -4,
      })
    ).toEqual(status({ source: "make" }));
  });

  it("accepts a wrapped list and reads anything else as empty", () => {
    expect(toPushSourceStatuses({ sources: [{ source: "n8n" }] })).toHaveLength(
      1
    );
    expect(toPushSourceStatuses(null)).toEqual([]);
  });
});

describe("receivingPushSources", () => {
  it("counts a live request and never a test-only one", () => {
    const ids = receivingPushSources([
      status({ source: "webhook", lastDeliveryAt: "2026-12-11T11:00:00Z" }),
      status({ source: "zapier", lastTestAt: "2026-12-11T11:00:00Z" }),
    ]);
    expect([...ids]).toEqual(["webhook-in"]);
  });

  it("is empty with no read", () => {
    expect(receivingPushSources(null).size).toBe(0);
  });
});

describe("pushStatusFor", () => {
  it("finds a source's entry by catalog id", () => {
    const list = [status({ source: "webhook" })];
    expect(pushStatusFor(list, "webhook-in")?.source).toBe("webhook");
    expect(pushStatusFor(list, "zapier")).toBeNull();
    expect(pushStatusFor(null, "webhook-in")).toBeNull();
  });
});

describe("status lines", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-11T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("says nothing has arrived", () => {
    expect(isWaitingForPush(null)).toBe(true);
    expect(pushDeliveryLine(null, "zapier")).toEqual({
      text: "No events received yet",
      tone: "waiting",
    });
    // A test-key request alone is still waiting for a live one.
    const testOnly = status({ lastTestAt: "2026-12-11T11:58:00Z" });
    expect(isWaitingForPush(testOnly)).toBe(true);
    expect(pushDeliveryLine(testOnly, "zapier").text).toBe(
      "No events received yet"
    );
  });

  it("describes the last live request and the total", () => {
    const s = status({
      lastDeliveryAt: "2026-12-11T11:55:00Z",
      deliveryCount: 1240,
      lastReceived: 12,
      lastAccepted: 12,
    });
    expect(isWaitingForPush(s)).toBe(false);
    expect(pushDeliveryLine(s, "zapier")).toEqual({
      text: "Last request 5 minutes ago: 12 received, 12 accepted, 0 skipped. 1,240 requests in total.",
      tone: "ok",
    });
  });

  it("uses the singular for one request", () => {
    const s = status({
      lastDeliveryAt: "2026-12-11T11:55:00Z",
      deliveryCount: 1,
      lastReceived: 3,
      lastAccepted: 2,
      lastSkipped: 1,
    });
    expect(pushDeliveryLine(s, "zapier").text).toBe(
      "Last request 5 minutes ago: 3 received, 2 accepted, 1 skipped. 1 request in total."
    );
  });

  it("says plainly when the last request skipped everything, and why", () => {
    const s = status({
      lastDeliveryAt: "2026-12-11T11:55:00Z",
      deliveryCount: 4,
      lastReceived: 12,
      lastSkipped: 12,
    });
    expect(pushDeliveryLine(s, "webhook-in")).toEqual({
      text: "Last request 5 minutes ago: all 12 were skipped. Each event needs a wallet, email or userId. 4 requests in total.",
      tone: "skipped",
    });
    expect(
      pushDeliveryLine({ ...s, lastReceived: 1, lastSkipped: 1 }, "spindl").text
    ).toBe(
      "Last request 5 minutes ago: the event was skipped. Each row needs an address. 4 requests in total."
    );
  });

  it("describes a test-key request separately", () => {
    expect(pushTestLine(status(), "zapier")).toBeNull();
    const s = status({
      lastTestAt: "2026-12-11T11:58:00Z",
      lastTestReceived: 1,
      lastTestAccepted: 1,
    });
    expect(pushTestLine(s, "zapier")).toEqual({
      text: "Test request 2 minutes ago: 1 received, 1 accepted (test key, nothing stored).",
      tone: "ok",
    });
    expect(
      pushTestLine(
        { ...s, lastTestReceived: 3, lastTestAccepted: 2, lastTestSkipped: 1 },
        "zapier"
      )?.text
    ).toBe(
      "Test request 2 minutes ago: 3 received, 2 accepted, 1 skipped (test key, nothing stored)."
    );
    expect(
      pushTestLine(
        { ...s, lastTestReceived: 2, lastTestAccepted: 0, lastTestSkipped: 2 },
        "zapier"
      )
    ).toEqual({
      text: "Test request 2 minutes ago: all 2 were skipped (test key, nothing stored). Each event needs a wallet, email or userId.",
      tone: "skipped",
    });
  });
});
