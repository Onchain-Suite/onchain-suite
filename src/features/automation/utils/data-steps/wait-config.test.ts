import { describe, expect, it } from "vitest";

import {
  isBuiltInWaitEvent,
  readWaitForMode,
  waitIssueField,
  waitOutlets,
  waitSeconds,
  waitSetupIssue,
  waitTooLong,
  waitUntilEventSummary,
  writeWaitMode,
} from "./wait-config";

const DAY = 86_400;

describe("waitSeconds", () => {
  it("reads every duration form the backend accepts", () => {
    expect(waitSeconds({ seconds: 60 })).toBe(60);
    expect(waitSeconds({ hours: 48 })).toBe(48 * 3600);
    expect(waitSeconds({ days: "2" })).toBe(2 * DAY);
    expect(waitSeconds({ delayMs: 5000 })).toBe(5);
    expect(waitSeconds({ amount: 2, unit: "days" })).toBe(2 * DAY);
    expect(waitSeconds({ duration: "2 days" })).toBe(2 * DAY);
    expect(waitSeconds({ seconds: 0 })).toBe(0);
  });
});

describe("the ceilings", () => {
  it("is 90 days waiting for an event, 365 for a fixed time", () => {
    expect(waitTooLong({ mode: "until_event", seconds: 90 * DAY })).toBe(false);
    expect(waitTooLong({ mode: "until_event", seconds: 91 * DAY })).toBe(true);
    expect(waitTooLong({ seconds: 91 * DAY })).toBe(false);
    expect(waitTooLong({ seconds: 366 * DAY })).toBe(true);
  });
});

describe("waitSetupIssue", () => {
  it("uses the backend's codes", () => {
    expect(waitSetupIssue({})?.code).toBe("INVALID_WAIT_CONFIG");
    expect(waitSetupIssue({ seconds: 400 * DAY })?.code).toBe(
      "WAIT_DURATION_TOO_LONG"
    );
    expect(waitSetupIssue({ mode: "until_event", seconds: 3600 })?.code).toBe(
      "WAIT_EVENT_MISSING"
    );
    expect(
      waitSetupIssue({
        mode: "until_event",
        seconds: 3600,
        waitFor: "List_Joined",
        filter: [{ path: "x", op: "eq", value: 1 }],
      })?.code
    ).toBe("WAIT_FILTER_UNSUPPORTED");
  });

  it("passes a complete wait, and a wall-clock one", () => {
    expect(
      waitSetupIssue({
        mode: "until_event",
        seconds: 2 * DAY,
        waitFor: "passport_completed",
        filter: [{ path: "source", op: "eq", value: "app" }],
      })
    ).toBeNull();
    expect(waitSetupIssue({ until: "09:00" })).toBeNull();
  });
});

describe("mode and display", () => {
  it("clears the event and its filter going back to a fixed time", () => {
    expect(writeWaitMode("duration")).toEqual({
      mode: undefined,
      waitFor: undefined,
      filter: undefined,
    });
    expect(writeWaitMode("until_event")).toEqual({ mode: "until_event" });
  });

  it("shows weeks as days once the wait is for an event", () => {
    expect(readWaitForMode({ seconds: 14 * DAY }, "duration")).toEqual({
      amount: "2",
      unit: "weeks",
    });
    expect(readWaitForMode({ seconds: 14 * DAY }, "until_event")).toEqual({
      amount: "14",
      unit: "days",
    });
  });

  it("knows built-in events whatever their case", () => {
    expect(isBuiltInWaitEvent("Email_Opened")).toBe(true);
    expect(isBuiltInWaitEvent("passport_completed")).toBe(false);
  });

  it("summarises the node in words", () => {
    expect(waitUntilEventSummary("passport_completed", "2 days")).toBe(
      "Until passport completed, up to 2 days"
    );
    expect(waitUntilEventSummary("", "2 days")).toBe("");
  });
});

describe("waitOutlets", () => {
  it("tells which of the two paths has an edge", () => {
    const edges = [
      { id: "1", source: "w", target: "a", sourceHandle: "matched" },
      { id: "2", source: "w", target: "b", label: "timeout" },
    ];
    expect(waitOutlets(edges, "w")).toEqual({ matched: true, timeout: true });
    expect(waitOutlets(edges.slice(1), "w")).toEqual({
      matched: false,
      timeout: true,
    });
    expect(waitOutlets([], null)).toEqual({ matched: false, timeout: false });
  });
});

describe("waitIssueField", () => {
  it("places each WAIT_* issue on its field", () => {
    expect(waitIssueField("hours", "WAIT_DURATION_INVALID")).toBe("duration");
    expect(waitIssueField("waitFor", "")).toBe("waitFor");
    expect(waitIssueField("", "WAIT_EVENT_MISSING")).toBe("waitFor");
    expect(waitIssueField("", "WAIT_FILTER_INVALID")).toBe("filter");
    expect(waitIssueField("", "WAIT_DURATION_TOO_LONG")).toBe("duration");
    expect(waitIssueField("", "INVALID_WAIT_CONFIG")).toBe("duration");
    expect(waitIssueField("", "WAIT_MODE_UNKNOWN")).toBe("mode");
    expect(waitIssueField("", "SOMETHING_ELSE")).toBeNull();
  });
});
