import { describe, expect, it } from "vitest";

import type { IndexedContractRow } from "./contract-rows";
import {
  contractsTile,
  productEventsTile,
  shortAddress,
  toEventsCatalog,
} from "./events";
import type {
  ContractIndexPhase,
  ContractIndexView,
} from "@/audience/contracts";

const row = (
  address: string,
  phase?: ContractIndexPhase
): IndexedContractRow => ({
  key: `base-mainnet:${address}`,
  chain: "base-mainnet",
  address,
  label: null,
  index: phase ? ({ id: `idx_${address}`, phase } as ContractIndexView) : null,
});

describe("contractsTile", () => {
  it("does not say 'none' before it knows", () => {
    expect(contractsTile(undefined).headline).toBe("Checking…");
    expect(contractsTile(null).headline).toBe("Could not check");
  });

  it("says indexing is optional when there is no contract", () => {
    expect(contractsTile([])).toMatchObject({
      headline: "None indexed",
      detail: expect.stringContaining("Optional"),
    });
  });

  it("counts what is indexed", () => {
    expect(contractsTile([row("0xa", "live")]).headline).toBe("1 indexed");
    expect(
      contractsTile(
        Array.from({ length: 1200 }, (_, i) => row(`0x${i}`, "live"))
      ).headline
    ).toBe("1,200 indexed");
  });

  // Staging showed "1 indexed · Live" for a single holders-only contract
  // while GET /contracts/indexes returned nothing.
  it("never counts a holders-only contract as indexed or live", () => {
    expect(contractsTile([row("0xa")])).toEqual({
      label: "Contracts",
      state: "none",
      headline: "0 indexed",
      detail:
        "1 contract is tracked for holders only. Index events to use them in Loops",
    });
    expect(contractsTile([row("0xa"), row("0xb")]).detail).toBe(
      "2 contracts are tracked for holders only. Index events to use them in Loops"
    );
  });

  it("counts only the indexes beside tracked-only contracts", () => {
    expect(contractsTile([row("0xa", "live"), row("0xb")])).toEqual({
      label: "Contracts",
      state: "live",
      headline: "1 indexed",
      detail:
        "Read from the chain as blocks land. 1 contract tracked for holders only",
    });
  });

  it("waits while indexes catch up and flags failed ones", () => {
    expect(contractsTile([row("0xa", "backfilling")])).toMatchObject({
      state: "waiting",
      headline: "1 indexed",
      detail: "Reading past blocks, live once caught up",
    });
    expect(
      contractsTile([row("0xa", "live"), row("0xb", "failed")])
    ).toMatchObject({
      state: "live",
      headline: "1 indexed",
      detail: "Read from the chain as blocks land. 1 failed",
    });
    expect(contractsTile([row("0xa", "failed"), row("0xb")])).toEqual({
      label: "Contracts",
      state: "error",
      headline: "0 indexed",
      detail:
        "1 index failed. Retry from its row. 1 contract tracked for holders only",
    });
  });

  it("does not count stopped indexes", () => {
    expect(contractsTile([row("0xa", "stopped")])).toMatchObject({
      state: "none",
      headline: "0 indexed",
      detail: "Indexing is stopped. Resume it from its row",
    });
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
    expect(contractsTile([]).state).toBe("none");
    expect(contractsTile([row("0xa", "live")]).state).toBe("live");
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
