import { describe, expect, it } from "vitest";

import {
  contractsTile,
  productEventsTile,
  shortAddress,
  toEventsCatalog,
} from "./events";

describe("contractsTile", () => {
  it("does not say 'none' before it knows", () => {
    expect(contractsTile(undefined).headline).toBe("Checking…");
    expect(contractsTile(null).headline).toBe("Could not check");
  });

  it("says indexing is optional when there is no contract", () => {
    expect(contractsTile(0)).toMatchObject({
      headline: "None indexed",
      detail: expect.stringContaining("Optional"),
    });
  });

  it("counts what is indexed", () => {
    expect(contractsTile(3).headline).toBe("3 indexed");
    expect(contractsTile(1200).headline).toBe("1,200 indexed");
  });
});

describe("tile state", () => {
  // The badge is only as sure as the data: no badge while checking.
  it("claims nothing while checking and flags a failed read", () => {
    expect(contractsTile(undefined).state).toBe("checking");
    expect(productEventsTile(undefined).state).toBe("checking");
    expect(contractsTile(null).state).toBe("error");
    expect(productEventsTile(null).state).toBe("error");
  });

  it("tells not set up, waiting, test-only and live apart", () => {
    expect(contractsTile(0).state).toBe("none");
    expect(contractsTile(2).state).toBe("live");
    expect(productEventsTile({ events: [], windowDays: 30 }).state).toBe(
      "waiting"
    );
    expect(
      productEventsTile({
        events: [{ event: "swap", count: 3, test: true }],
        windowDays: 30,
      }).state
    ).toBe("test");
    expect(
      productEventsTile({
        events: [{ event: "swap", count: 3 }],
        windowDays: 30,
      }).state
    ).toBe("live");
  });
});

describe("productEventsTile", () => {
  it("tells loading, a failed read and an empty catalog apart", () => {
    expect(productEventsTile(undefined).headline).toBe("Checking…");
    expect(productEventsTile(null).headline).toBe("Could not check");
    expect(productEventsTile({ events: [], windowDays: 30 })).toMatchObject({
      headline: "None yet",
      detail: "Nothing has arrived in the last 30 days",
    });
  });

  it("counts event names and their volume over the window", () => {
    expect(
      productEventsTile({
        events: [
          { event: "signed_up", count: 1200 },
          { event: "deposit_completed", count: 34 },
        ],
        windowDays: 30,
      })
    ).toEqual({
      label: "Product events",
      state: "live",
      headline: "2 events arriving",
      detail: "1,234 in the last 30 days",
    });
  });

  it("uses the singular for one event", () => {
    expect(
      productEventsTile({
        events: [{ event: "signed_up", count: 1 }],
        windowDays: 7,
      })
    ).toMatchObject({
      headline: "1 event arriving",
      detail: "1 in the last 7 days",
    });
  });

  it("counts live traffic only and says when there are only test events", () => {
    expect(
      productEventsTile({
        events: [
          { event: "swap", count: 6, liveCount: 2, testCount: 4 },
          { event: "first_deposit", count: 5, testCount: 5, test: true },
        ],
        windowDays: 30,
      })
    ).toMatchObject({
      headline: "1 event arriving",
      detail: "2 in the last 30 days",
    });
    expect(
      productEventsTile({
        events: [{ event: "first_deposit", count: 5, test: true }],
        windowDays: 30,
      })
    ).toMatchObject({
      headline: "Only test events",
      detail: "1 sent with a test key, nothing live in the last 30 days",
    });
  });
});

describe("shortAddress", () => {
  it("shortens a full address and leaves a short one whole", () => {
    expect(shortAddress("0x1f9840a85d5af5bf1d1762f925bdaddc4201f984")).toBe(
      "0x1f9840a8…01f984"
    );
    expect(shortAddress("vault.eth")).toBe("vault.eth");
  });
});

describe("toEventsCatalog", () => {
  it("drops nameless events and defaults the window", () => {
    expect(
      toEventsCatalog({
        events: [{ event: "deposit", count: 4 }, { count: 2 }],
      })
    ).toEqual({ events: [{ event: "deposit", count: 4 }], windowDays: 30 });
  });

  it("keeps the live/test split and the test flag", () => {
    expect(
      toEventsCatalog({
        events: [
          { event: "a", count: 6, liveCount: 2, testCount: 4, test: false },
          { event: "b", count: 5, liveCount: 0, testCount: 5, test: true },
        ],
        windowDays: 30,
      }).events
    ).toEqual([
      { event: "a", count: 6, liveCount: 2, testCount: 4 },
      { event: "b", count: 5, liveCount: 0, testCount: 5, test: true },
    ]);
  });
});
