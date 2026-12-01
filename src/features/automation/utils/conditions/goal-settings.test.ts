import { describe, expect, it } from "vitest";

import {
  clampWindowDays,
  readExitRules,
  readGoal,
  writeExitRules,
  writeGoal,
} from "./goal-settings";

describe("readGoal", () => {
  it("shows a legacy { event } goal as an event condition that does not exit", () => {
    expect(
      readGoal({ goal: { event: " email_opened ", windowDays: 7 } })
    ).toEqual({
      condition: {
        kind: "event",
        event: "email_opened",
        op: "happened",
        since: "entry",
      },
      windowDays: 7,
      exitOnConversion: false,
      legacy: true,
    });
  });

  it("keeps an explicit exit on a legacy goal", () => {
    expect(
      readGoal({ goal: { event: "x", exitOnConversion: true } })
    ).toMatchObject({
      exitOnConversion: true,
      windowDays: 30,
    });
  });

  it("reads the condition shape, where an omitted exit means true", () => {
    const condition = { kind: "field", key: "tier", op: "eq", value: "gold" };
    expect(readGoal({ goal: { condition } })).toEqual({
      condition,
      windowDays: 30,
      exitOnConversion: true,
      legacy: false,
    });
    expect(
      readGoal({ goal: { condition, exitOnConversion: false } })
        ?.exitOnConversion
    ).toBe(false);
  });

  it("has no goal for nothing, an empty legacy event, or an unreadable condition", () => {
    expect(readGoal({})).toBeNull();
    expect(readGoal({ goal: { event: "  " } })).toBeNull();
    expect(readGoal({ goal: { condition: "purchase" } })).toBeNull();
    expect(readGoal({ goal: "purchase" })).toBeNull();
  });
});

describe("writeGoal", () => {
  it("writes the new shape whole, dropping the legacy event key", () => {
    const legacy = readGoal({ goal: { event: "email_opened", windowDays: 7 } });
    if (!legacy) throw new Error("expected a legacy goal");
    const next = writeGoal(
      {
        reentry: { mode: "once" },
        goal: { event: "email_opened", windowDays: 7 },
      },
      { ...legacy, windowDays: 200 }
    );
    expect(next).toEqual({
      reentry: { mode: "once" },
      goal: {
        condition: {
          kind: "event",
          event: "email_opened",
          op: "happened",
          since: "entry",
        },
        windowDays: 90,
        exitOnConversion: false,
      },
    });
  });

  it("removes the goal for null without touching other settings", () => {
    expect(writeGoal({ goal: { event: "x" }, frequencyCap: 1 }, null)).toEqual({
      frequencyCap: 1,
    });
  });
});

describe("clampWindowDays", () => {
  it("keeps 1-90 whole days and defaults the unreadable to 30", () => {
    expect(clampWindowDays(0)).toBe(30);
    expect(clampWindowDays("abc")).toBe(30);
    expect(clampWindowDays(Number.NaN)).toBe(30);
    expect(clampWindowDays(0.4)).toBe(1);
    expect(clampWindowDays("14")).toBe(14);
    expect(clampWindowDays(1e9)).toBe(90);
  });
});

describe("exit rules", () => {
  it("reads only condition-shaped rules and removes the key when empty", () => {
    const rule = {
      kind: "event",
      event: "unsubscribed",
      op: "happened",
      since: "entry",
    };
    expect(readExitRules({ exitRules: [rule, 3, null] })).toEqual([rule]);
    expect(readExitRules({ exitRules: "x" })).toEqual([]);
    expect(writeExitRules({ exitRules: [rule] }, [])).toEqual({});
  });

  it("never writes more than the backend's 10", () => {
    const rule = { any: [] };
    const next = writeExitRules(
      {},
      Array.from({ length: 12 }, () => rule)
    );
    expect((next.exitRules as unknown[]).length).toBe(10);
  });
});
