import { describe, expect, it } from "vitest";

import { issuesForNode, sortIssuesByField } from "./step-issues";
import type { BuilderIssue } from "@/features/automation/utils/builder-issues";

const issue = (over: Partial<BuilderIssue>): BuilderIssue => ({
  id: over.code ?? "x",
  severity: "error",
  code: "X",
  message: "m",
  source: "server",
  ...over,
});

describe("issuesForNode", () => {
  it("keeps only the step's issues", () => {
    const list = [issue({ nodeId: "a" }), issue({ nodeId: "b" }), issue({})];
    expect(issuesForNode(list, "a")).toHaveLength(1);
    expect(issuesForNode(list, null)).toEqual([]);
  });
});

describe("sortIssuesByField", () => {
  const fieldOf = (key: string) =>
    ({ key: "key", value: "value", seconds: "duration" })[key] ?? null;

  it("places an issue on the field its path names", () => {
    const { byField, step } = sortIssuesByField(
      [
        issue({ code: "FIELD_TRIGGER_KEY_UNDEFINED", path: "data.key" }),
        issue({ code: "WAIT_DURATION_INVALID", path: "data.seconds" }),
      ],
      fieldOf
    );
    expect(byField.get("key")?.[0].code).toBe("FIELD_TRIGGER_KEY_UNDEFINED");
    expect(byField.get("duration")?.[0].path).toBe("seconds");
    expect(step).toEqual([]);
  });

  it("falls back to the code, then to the step as a whole", () => {
    const { byField, step } = sortIssuesByField(
      [
        issue({ code: "FIELD_TRIGGER_VALUE_MISSING" }),
        issue({ code: "INVALID_WAIT_CONFIG", path: "data" }),
      ],
      fieldOf,
      (code) => (code.includes("VALUE") ? "value" : null)
    );
    expect(byField.get("value")).toHaveLength(1);
    expect(step.map((i) => i.code)).toEqual(["INVALID_WAIT_CONFIG"]);
  });

  it("leaves local pre-flight issues to the panel's own hints", () => {
    const { byField, step } = sortIssuesByField(
      [issue({ source: "local", path: "data.key" })],
      fieldOf
    );
    expect(byField.size).toBe(0);
    expect(step).toEqual([]);
  });
});
