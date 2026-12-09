import { describe, expect, it } from "vitest";

import type { ContractIndexView } from "../contracts";
import {
  applyIndexAction,
  availableIndexActions,
  indexActionErrorMessage,
  indexRetryState,
  replaceIndex,
  retryStateLabel,
} from "./contract-index-retry";

const NOW = Date.parse("2026-12-09T12:00:00");
const inMinutes = (m: number) => new Date(NOW + m * 60_000).toISOString();

const view = (over: Partial<ContractIndexView> = {}): ContractIndexView => ({
  id: "idx_1",
  chain: "eth-mainnet",
  address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  label: "USDC",
  contractName: "FiatTokenProxy",
  phase: "backfilling",
  eventsIndexed: 10,
  events: [],
  startMode: "deployment",
  fromBlock: 1,
  scannedTo: 500,
  headBlock: 900,
  progress: 0.5,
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

describe("indexRetryState", () => {
  it("is quiet for a healthy index", () => {
    expect(indexRetryState(view(), NOW)).toBeNull();
    expect(indexRetryState(view({ phase: "stopped" }), NOW)).toBeNull();
  });

  it("reads a scheduled automatic retry with its attempt and time", () => {
    const state = indexRetryState(
      view({ attempt: 2, retryCount: 1, nextRetryAt: inMinutes(5) }),
      NOW
    );
    expect(state).toMatchObject({
      kind: "scheduled",
      attempt: 2,
      maxAttempts: 3,
    });
    expect(retryStateLabel(state, NOW)).toBe(
      "Retrying (attempt 2 of 3) at 12:05 PM"
    );
  });

  it("reads a retry whose time has passed as running", () => {
    const state = indexRetryState(
      view({ attempt: 3, retryCount: 2, nextRetryAt: inMinutes(-1) }),
      NOW
    );
    expect(retryStateLabel(state, NOW)).toBe("Retrying (attempt 3 of 3)");
  });

  it("reads a provider backoff as a quiet line, not a failure", () => {
    const state = indexRetryState(
      view({
        backoffUntil: inMinutes(1),
        lastError: "The chain data provider is rate limiting us.",
      }),
      NOW
    );
    expect(state?.kind).toBe("backoff");
    expect(retryStateLabel(state, NOW)).toBe(
      "The chain data provider is rate limiting us. Resuming at 12:01 PM."
    );
  });

  it("reads a failed index with its last error, retryable unless capped", () => {
    expect(
      indexRetryState(
        view({ phase: "failed", lastError: "No timestamp for block 12" }),
        NOW
      )
    ).toEqual({
      kind: "failed",
      message: "No timestamp for block 12",
      retryable: true,
    });
    expect(
      indexRetryState(
        view({ phase: "failed", error: "EVENT_CAP_REACHED: stopped" }),
        NOW
      )
    ).toMatchObject({ retryable: false });
  });
});

describe("availableIndexActions", () => {
  it.each([
    ["pending", ["stop"]],
    ["backfilling", ["stop"]],
    ["live", ["stop"]],
    ["stopped", ["resume"]],
    ["failed", ["retry"]],
  ] as const)("%s offers %j", (phase, actions) => {
    expect(availableIndexActions(view({ phase }))).toEqual(actions);
  });

  it("offers no retry for an index at its event cap", () => {
    expect(
      availableIndexActions(
        view({ phase: "failed", error: "EVENT_CAP_REACHED: stopped" })
      )
    ).toEqual([]);
  });
});

describe("applyIndexAction", () => {
  it("stop keeps the events and drops a pending retry", () => {
    const next = applyIndexAction(
      view({ nextRetryAt: inMinutes(5), retryCount: 1 }),
      "stop"
    );
    expect(next).toMatchObject({
      phase: "stopped",
      eventsIndexed: 10,
      nextRetryAt: null,
    });
  });

  it("resume and retry restart from the cursor with a clean slate", () => {
    for (const [phase, action] of [
      ["stopped", "resume"],
      ["failed", "retry"],
    ] as const) {
      expect(
        applyIndexAction(
          view({ phase, retryCount: 2, attempt: 3, lastError: "x" }),
          action
        )
      ).toMatchObject({
        phase: "backfilling",
        attempt: 1,
        retryCount: 0,
        lastError: null,
        scannedTo: 500,
      });
    }
    expect(
      applyIndexAction(view({ phase: "stopped", scannedTo: null }), "resume")
        .phase
    ).toBe("pending");
  });
});

describe("replaceIndex", () => {
  it("swaps the one index and leaves a list without it untouched", () => {
    const list = [view(), view({ id: "idx_2" })];
    const next = replaceIndex(list, "idx_2", (i) => ({ ...i, phase: "live" }));
    expect(next?.map((i) => i.phase)).toEqual(["backfilling", "live"]);
    expect(replaceIndex(list, "nope", (i) => i)).toBe(list);
    expect(replaceIndex(undefined, "idx_1", (i) => i)).toBeUndefined();
  });
});

describe("indexActionErrorMessage", () => {
  const err = (code: string) =>
    Object.assign(new Error("server"), { code, status: 409 });
  it("explains each lifecycle refusal", () => {
    expect(indexActionErrorMessage(err("EVENT_CAP_REACHED"), "retry")).toMatch(
      /event limit/
    );
    expect(indexActionErrorMessage(err("INDEX_STOPPED"), "retry")).toMatch(
      /Resume it/
    );
    expect(indexActionErrorMessage(err("ALREADY_INDEXED"), "resume")).toMatch(
      /added again/
    );
    expect(
      indexActionErrorMessage(new Error("timeout of 15000ms exceeded"), "stop")
    ).toBe("The stop took too long. Try again.");
  });
});
