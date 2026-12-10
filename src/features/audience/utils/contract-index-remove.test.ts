import { describe, expect, it } from "vitest";

import type { ContractIndexView } from "../contracts";
import {
  indexDisplayName,
  isDeleteResult,
  isIndexAlreadyGone,
  removeConfirmCopy,
  removedMessage,
  removeIndexErrorMessage,
  withoutIndex,
} from "./contract-index-remove";

const view = (over: Partial<ContractIndexView> = {}): ContractIndexView => ({
  id: "idx_1",
  chain: "eth-mainnet",
  address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  label: "USDC",
  contractName: "FiatTokenProxy",
  phase: "live",
  eventsIndexed: 1240,
  events: [],
  startMode: "deployment",
  fromBlock: 1,
  scannedTo: 900,
  headBlock: 900,
  progress: 1,
  lastEventAt: null,
  lastSliceAt: null,
  error: null,
  attempt: 1,
  maxAttempts: 3,
  retryCount: 0,
  nextRetryAt: null,
  backoffUntil: null,
  lastError: null,
  createdAt: "2026-12-09T00:00:00Z",
  ...over,
});

describe("withoutIndex", () => {
  it("drops the one index and keeps the rest in order", () => {
    const list = [view({ id: "a" }), view({ id: "b" }), view({ id: "c" })];
    expect(withoutIndex(list, "b")?.map((i) => i.id)).toEqual(["a", "c"]);
  });

  it("returns the same list when the index is not there", () => {
    const list = [view({ id: "a" })];
    expect(withoutIndex(list, "zzz")).toBe(list);
    expect(withoutIndex(undefined, "a")).toBeUndefined();
  });
});

describe("isIndexAlreadyGone", () => {
  it("is true for a 404 only", () => {
    expect(isIndexAlreadyGone({ status: 404 })).toBe(true);
    expect(isIndexAlreadyGone({ status: 409 })).toBe(false);
    expect(isIndexAlreadyGone(new Error("network"))).toBe(false);
    expect(isIndexAlreadyGone(null)).toBe(false);
  });
});

describe("removeConfirmCopy", () => {
  it("says what is deleted, that it is permanent, and that Stop keeps events", () => {
    const copy = removeConfirmCopy(view());
    expect(copy.title).toBe("Remove USDC permanently?");
    expect(copy.body).toContain("1,240 indexed events");
    expect(copy.body).toContain("cannot be undone");
    expect(copy.body).toContain("use Stop instead");
    expect(copy.confirm).toBe("Delete index and events");
  });

  it("counts one event in the singular", () => {
    expect(removeConfirmCopy(view({ eventsIndexed: 1 })).body).toContain(
      "its 1 indexed event from"
    );
  });

  it("falls back to the contract name, then to a generic name", () => {
    expect(indexDisplayName(view({ label: null }))).toBe("FiatTokenProxy");
    expect(indexDisplayName(view({ label: null, contractName: null }))).toBe(
      "this contract"
    );
  });

  it("never uses an em-dash", () => {
    const copy = removeConfirmCopy(view());
    const text = [copy.title, copy.body, copy.confirm].join(" ");
    expect(text).not.toContain(String.fromCharCode(0x2014));
  });
});

describe("removedMessage", () => {
  it("states what was deleted", () => {
    expect(
      removedMessage(view(), {
        deleted: true,
        eventsDeleted: 1240,
        pending: false,
      })
    ).toBe("Removed USDC and its 1,240 indexed events.");
  });

  it("says the rest is on its way for a large index", () => {
    expect(
      removedMessage(view(), {
        deleted: true,
        eventsDeleted: 200_000,
        pending: true,
      })
    ).toBe("Removed USDC. Its 200,000 indexed events are being deleted.");
  });

  it("does not invent a count when the index was already gone", () => {
    expect(removedMessage(view(), null)).toBe("Removed USDC.");
  });
});

describe("removeIndexErrorMessage", () => {
  it("maps INDEX_BUSY and timeouts, else passes the server message", () => {
    expect(
      removeIndexErrorMessage(
        Object.assign(new Error("busy"), { code: "INDEX_BUSY" })
      )
    ).toMatch(/busy writing/);
    expect(
      removeIndexErrorMessage(new Error("timeout of 30000ms exceeded"))
    ).toMatch(/took too long/);
    expect(removeIndexErrorMessage(new Error("Forbidden"))).toBe("Forbidden");
    expect(removeIndexErrorMessage(null)).toBe("Could not remove this index.");
  });
});

describe("isDeleteResult", () => {
  it("accepts a real delete answer", () => {
    expect(
      isDeleteResult({ deleted: true, eventsDeleted: 65, pending: false })
    ).toBe(true);
    expect(isDeleteResult({ deleted: true, eventsDeleted: 0 })).toBe(true);
  });

  it("rejects the old soft-stop answer and anything without a count", () => {
    expect(isDeleteResult({ id: "x", phase: "stopped" })).toBe(false);
    expect(isDeleteResult({ deleted: true })).toBe(false);
    expect(isDeleteResult({ deleted: true, eventsDeleted: Number.NaN })).toBe(
      false
    );
    expect(isDeleteResult(null)).toBe(false);
    expect(isDeleteResult(undefined)).toBe(false);
  });
});
