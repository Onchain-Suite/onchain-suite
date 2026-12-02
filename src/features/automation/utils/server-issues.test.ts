import { describe, expect, it } from "vitest";

import {
  AUTOMATION_BUILDER_INVALID,
  withApiErrorFields,
} from "./builder-issues";
import {
  isBuilderInvalidError,
  parseBuilderErrorIssues,
  parseValidationIssues,
  parseWatchesSkipped,
  parseWatchState,
} from "./server-issues";

describe("parseValidationIssues", () => {
  it("reads errors and warnings, keeping the node each belongs to", () => {
    const issues = parseValidationIssues({
      errors: [
        {
          code: "INVALID_EMAIL_CONFIG",
          message: "Subject is required",
          nodeId: "email-1",
        },
      ],
      warnings: [{ code: "DISCONNECTED_NODE", nodeId: "wait-2" }],
    });

    expect(issues).toHaveLength(2);
    expect(issues[0]).toMatchObject({
      severity: "error",
      nodeId: "email-1",
      message: "Subject is required",
    });
    // No message on the warning - the code is humanized rather than shown raw.
    expect(issues[1]).toMatchObject({
      severity: "warning",
      nodeId: "wait-2",
      message: "Disconnected node",
    });
  });

  it("accepts bare strings and the alternate node id spellings", () => {
    expect(
      parseValidationIssues({ errors: ["Flow has no trigger"] })[0]
    ).toMatchObject({
      severity: "error",
      message: "Flow has no trigger",
    });
    expect(
      parseValidationIssues({ errors: [{ message: "bad", step_id: "s-9" }] })[0]
    ).toMatchObject({ nodeId: "s-9" });
  });

  it("returns nothing for a payload with no issue arrays", () => {
    expect(parseValidationIssues({ ok: true })).toEqual([]);
    expect(parseValidationIssues(null)).toEqual([]);
  });
});

describe("parseBuilderErrorIssues", () => {
  it("digs the per-step errors out of a thrown AUTOMATION_BUILDER_INVALID", () => {
    const error = withApiErrorFields(
      new Error("Automation builder graph is invalid"),
      {
        code: AUTOMATION_BUILDER_INVALID,
        details: {
          errors: [{ message: "Pick a template", nodeId: "email-1" }],
        },
      }
    );

    expect(parseBuilderErrorIssues(error)).toMatchObject([
      { severity: "error", nodeId: "email-1", message: "Pick a template" },
    ]);
    expect(isBuilderInvalidError(error)).toBe(true);
  });

  it("falls back to the raw response body when details carries nothing", () => {
    const error = withApiErrorFields(new Error("nope"), {
      body: {
        error: {
          errors: [{ message: "Wait needs a duration", nodeId: "wait-1" }],
        },
      },
    });

    expect(parseBuilderErrorIssues(error)).toMatchObject([
      { nodeId: "wait-1" },
    ]);
  });

  it("recognizes the graph rejection from its message when no code came through", () => {
    expect(
      isBuilderInvalidError(new Error("Automation builder graph is invalid"))
    ).toBe(true);
    expect(
      isBuilderInvalidError(new Error("Request failed with status code 500"))
    ).toBe(false);
  });

  it("returns nothing for an unstructured error", () => {
    expect(parseBuilderErrorIssues(new Error("boom"))).toEqual([]);
    expect(parseBuilderErrorIssues("boom")).toEqual([]);
  });
});

describe("parseWatchesSkipped", () => {
  it("turns a publish's skipped watches into per-step warnings", () => {
    const issues = parseWatchesSkipped({
      status: "active",
      watchesRegistered: 1,
      watchesSkipped: [
        {
          nodeId: "t2",
          code: "WATCH_NO_ADDRESS",
          reason: "no contract address configured",
        },
      ],
    });

    expect(issues).toMatchObject([
      {
        severity: "warning",
        nodeId: "t2",
        code: "WATCH_NO_ADDRESS",
        message: "This trigger is not live - no contract address configured",
      },
    ]);
    expect(issues[0].hint).toMatch(/contract address/);
  });

  it("is empty for a clean publish", () => {
    expect(
      parseWatchesSkipped({ watchesRegistered: 2, watchesSkipped: [] })
    ).toEqual([]);
    expect(parseWatchesSkipped(null)).toEqual([]);
  });
});

describe("parseWatchState", () => {
  it("flags a trigger that never bound, naming the node", () => {
    expect(
      parseWatchState({
        subscriptions: "known",
        triggers: [
          {
            nodeId: "t1",
            live: false,
            code: "WATCH_NO_CHAIN",
            reason: "no chain configured",
          },
        ],
      })
    ).toMatchObject([
      {
        severity: "warning",
        nodeId: "t1",
        code: "WATCH_NO_CHAIN",
        message: "This trigger is not live - no chain configured",
      },
    ]);
  });

  it("flags a watch the reconciler dropped after a clean publish", () => {
    const issues = parseWatchState({
      subscriptions: "known",
      triggers: [{ nodeId: "t1", live: false, watchStatus: "failed" }],
    });

    expect(issues).toMatchObject([{ code: "WATCH_FAILED", nodeId: "t1" }]);
  });

  it("says nothing about a live trigger, and reports one that errored", () => {
    expect(
      parseWatchState({
        subscriptions: "known",
        triggers: [
          {
            nodeId: "t1",
            live: true,
            watchStatus: "active",
            lastEventAt: null,
            lastError: null,
          },
        ],
      })
    ).toEqual([]);

    expect(
      parseWatchState({
        subscriptions: "known",
        triggers: [
          {
            nodeId: "t1",
            live: true,
            lastError: "provider rejected the filter",
          },
        ],
      })
    ).toMatchObject([
      {
        severity: "warning",
        code: "WATCH_FAILED",
        message:
          "This trigger reported an error - provider rejected the filter",
      },
    ]);
  });

  it("does NOT call a trigger dead when the subscription read itself failed", () => {
    // `unavailable` means we could not read - a missing binding proves nothing.
    expect(
      parseWatchState({
        subscriptions: "unavailable",
        triggers: [
          {
            nodeId: "t1",
            live: false,
            code: "WATCH_NOT_REGISTERED",
            reason: "…",
          },
        ],
      })
    ).toEqual([]);
    // A recorded skip is still accurate in that state - it comes from the
    // automation row, not the subscription read.
    expect(
      parseWatchState({
        subscriptions: "unavailable",
        triggers: [
          {
            nodeId: "t1",
            live: false,
            code: "WATCH_NO_ADDRESS",
            reason: "no contract address configured",
          },
        ],
      })
    ).toMatchObject([{ code: "WATCH_NO_ADDRESS" }]);
  });

  it("is empty for a payload it cannot read", () => {
    expect(parseWatchState(null)).toEqual([]);
    expect(parseWatchState({ subscriptions: "known" })).toEqual([]);
  });
});
