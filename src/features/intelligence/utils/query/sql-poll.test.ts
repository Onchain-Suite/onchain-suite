import { describe, expect, it } from "vitest";

import { isSqlPollTimedOut } from "./sql-poll";

const base = { startedAt: 1_000, timeoutMs: 90_000 };

describe("isSqlPollTimedOut", () => {
  it("is false before the window elapses", () => {
    expect(
      isSqlPollTimedOut({ ...base, status: "running", lastObservedAt: 90_999 })
    ).toBe(false);
  });

  it("is true once the last observation is past the window", () => {
    expect(
      isSqlPollTimedOut({ ...base, status: "running", lastObservedAt: 91_000 })
    ).toBe(true);
  });

  it("never times out a terminal run or a run that has not started", () => {
    expect(
      isSqlPollTimedOut({ ...base, status: "completed", lastObservedAt: 1e9 })
    ).toBe(false);
    expect(
      isSqlPollTimedOut({ ...base, status: "failed", lastObservedAt: 1e9 })
    ).toBe(false);
    expect(
      isSqlPollTimedOut({
        ...base,
        startedAt: null,
        status: "running",
        lastObservedAt: 1e9,
      })
    ).toBe(false);
  });

  it("a restarted poll (later startedAt) is not timed out by old observations", () => {
    expect(
      isSqlPollTimedOut({
        status: "running",
        startedAt: 200_000,
        lastObservedAt: 91_000,
        timeoutMs: 90_000,
      })
    ).toBe(false);
  });
});
