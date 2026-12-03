import { describe, expect, it } from "vitest";

import {
  assignIssuesToRows,
  exitRuleIssuesOf,
  goalIssuesOf,
  pathUnder,
} from "./condition-issues";
import type { BuilderIssue } from "@/features/automation/utils/builder-issues";
import { parseValidationIssues } from "@/features/automation/utils/server-issues";

const issue = (
  path: string,
  code = "X",
  severity: BuilderIssue["severity"] = "error"
): BuilderIssue => ({
  id: path,
  severity,
  code,
  message: code,
  path,
  source: "server",
});

describe("pathUnder", () => {
  it("respects segment boundaries", () => {
    expect(pathUnder("all[1].value", "all[1]")).toBe("value");
    expect(pathUnder("all[10].value", "all[1]")).toBeNull();
    expect(pathUnder("settings.exitRules[2]", "settings.exitRules")).toBe(
      "[2]"
    );
    expect(pathUnder("x", "x")).toBe("");
    expect(pathUnder("anything", "")).toBe("anything");
  });
});

describe("parsing the server verdict", () => {
  it("keeps the path a goal issue carries in place of a nodeId", () => {
    const parsed = parseValidationIssues({
      errors: [
        {
          code: "GOAL_FIELD_VALUE_MISSING",
          path: "settings.goal.condition.all[1].value",
          message: "needs a value",
        },
      ],
      warnings: [
        {
          code: "EXIT_RULE_FIELD_UNDEFINED",
          path: "settings.exitRules[0]",
          message: "not defined",
        },
      ],
    });
    expect(parsed.map((p) => [p.severity, p.path, p.nodeId])).toEqual([
      ["error", "settings.goal.condition.all[1].value", undefined],
      ["warning", "settings.exitRules[0]", undefined],
    ]);
  });
});

describe("goalIssuesOf", () => {
  it("splits condition issues from issues about the goal itself", () => {
    const out = goalIssuesOf([
      issue("settings.goal.condition.any[0].event", "GOAL_EVENT_NAME_MISSING"),
      issue("settings.goal.condition", "GOAL_FIELD_UNDEFINED", "warning"),
      issue("settings.goal.windowDays", "GOAL_WINDOW_INVALID"),
      issue("settings.goal", "GOAL_MISSING_CONDITION"),
      issue("settings.exitRules[0]", "EXIT_RULE_X"),
      { ...issue("", "NODE"), path: undefined, nodeId: "n1" },
    ]);
    expect(out.condition.map((i) => [i.code, i.path, i.severity])).toEqual([
      ["GOAL_EVENT_NAME_MISSING", "any[0].event", "error"],
      ["GOAL_FIELD_UNDEFINED", "", "warning"],
    ]);
    expect(out.goal.map((i) => [i.code, i.path])).toEqual([
      ["GOAL_WINDOW_INVALID", "windowDays"],
      ["GOAL_MISSING_CONDITION", ""],
    ]);
  });
});

describe("exitRuleIssuesOf", () => {
  it("files each issue under its rule, relative to it", () => {
    const out = exitRuleIssuesOf([
      issue(
        "settings.exitRules[2].all[0].value",
        "EXIT_RULE_FIELD_VALUE_INVALID"
      ),
      issue("settings.exitRules[0]", "EXIT_RULE_EVENT_INGEST_ONLY", "warning"),
      issue("settings.exitRules", "EXIT_RULES_INVALID"),
      issue("settings.goal.condition", "GOAL_X"),
    ]);
    expect(out.byRule[0]?.map((i) => i.path)).toEqual([""]);
    expect(out.byRule[1]).toBeUndefined();
    expect(out.byRule[2]?.map((i) => i.path)).toEqual(["all[0].value"]);
    expect(out.list.map((i) => i.code)).toEqual(["EXIT_RULES_INVALID"]);
  });
});

describe("assignIssuesToRows", () => {
  const rows = new Map([
    ["a", "all[0]"],
    ["g", "all[1]"],
    ["c", "all[1].any[0]"],
    ["d", "all[10]"],
  ]);
  const rel = (path: string) => ({
    severity: "error" as const,
    code: "X",
    message: path,
    path,
  });

  it("gives an issue to the deepest row it points into", () => {
    const { byRow, unassigned } = assignIssuesToRows(
      [
        rel("all[1].any[0].value"),
        rel("all[1]"),
        rel("all[10].key"),
        rel("all[0].where[1]"),
      ],
      rows
    );
    expect(byRow.get("c")?.map((i) => i.path)).toEqual(["all[1].any[0].value"]);
    expect(byRow.get("g")?.map((i) => i.path)).toEqual(["all[1]"]);
    expect(byRow.get("d")?.map((i) => i.path)).toEqual(["all[10].key"]);
    expect(byRow.get("a")?.map((i) => i.path)).toEqual(["all[0].where[1]"]);
    expect(unassigned).toEqual([]);
  });

  it("leaves whole-condition issues to the editor when no row is the root", () => {
    const { unassigned } = assignIssuesToRows([rel("")], rows);
    expect(unassigned.map((i) => i.path)).toEqual([""]);
  });

  it("gives everything to a bare single rule, whose path is the root", () => {
    const { byRow } = assignIssuesToRows(
      [rel(""), rel("value")],
      new Map([["only", ""]])
    );
    expect(byRow.get("only")?.length).toBe(2);
  });
});
