import { describe, expect, it } from "vitest";

import {
  branchIssuesOf,
  branchSetupIssue,
  conditionBranchSummary,
  convertLegacyPath,
  fillBranchTargets,
  readBranchPaths,
  releaseBranchTargets,
  writeBranchPaths,
} from "./branch-rules";
import type { BuilderIssue } from "@/features/automation/utils/builder-issues";

const vip = { kind: "field", key: "points", op: "gte", value: 1000 } as const;

describe("reading a branch's paths", () => {
  it("tells contact-condition rules from legacy ones", () => {
    const paths = readBranchPaths({
      branches: [
        { id: "a", label: "VIP", condition: vip, target: "n1" },
        { id: "b", field: "tier", operator: "eq", value: "gold" },
        // A legacy rule may name its field in a STRING `condition`.
        { id: "c", condition: "tier", operator: "exists" },
      ],
    });
    expect(paths.map((p) => p.kind)).toEqual(["condition", "legacy", "legacy"]);
    expect(paths[0]).toMatchObject({ label: "VIP", condition: vip });
    expect(paths[2]).toMatchObject({ field: "tier", operator: "exists" });
  });

  it("falls back to the runtime's `rules` key", () => {
    expect(readBranchPaths({ rules: [{ field: "x" }] })).toHaveLength(1);
  });
});

describe("writeBranchPaths", () => {
  it("writes only `branches` once a path is a contact condition", () => {
    const out = writeBranchPaths([
      {
        id: "a",
        kind: "condition",
        label: " VIP ",
        condition: vip,
        target: "",
      },
    ]);
    expect(out).toEqual({
      branches: [{ id: "a", label: "VIP", condition: vip, target: "" }],
      rules: undefined,
    });
  });

  it("keeps a legacy-only branch exactly as it was written before", () => {
    const out = writeBranchPaths([
      {
        id: "b",
        kind: "legacy",
        field: "tier",
        operator: "eq",
        value: "gold",
        target: "n2",
      },
    ]);
    expect(out.branches).toEqual(out.rules);
  });
});

describe("convertLegacyPath", () => {
  it("becomes a field condition on the same key, value typed", () => {
    const path = convertLegacyPath({
      id: "b",
      kind: "legacy",
      field: "points",
      operator: "gte",
      value: "1000",
      target: "n2",
    });
    expect(path).toEqual({
      id: "b",
      kind: "condition",
      label: "",
      condition: { kind: "field", key: "points", op: "gte", value: 1000 },
      target: "n2",
    });
  });

  it("drops the value for exists and reads unknown operators as eq", () => {
    const base = { id: "b", kind: "legacy" as const, field: "f", target: "" };
    expect(
      convertLegacyPath({ ...base, operator: "exists", value: "x" }).condition
    ).toEqual({ kind: "field", key: "f", op: "exists" });
    expect(
      convertLegacyPath({ ...base, operator: "equals", value: "x" }).condition
    ).toEqual({ kind: "field", key: "f", op: "eq", value: "x" });
  });
});

describe("targets at the wire boundary", () => {
  const edges = [
    { id: "1", source: "b", target: "yes1", sourceHandle: "yes" },
    { id: "2", source: "b", target: "no1", sourceHandle: "no" },
  ];
  const canvas = [
    {
      id: "b",
      type: "branch",
      data: {
        branches: [
          { id: "a", condition: vip, target: "" },
          { id: "c", condition: vip, target: "elsewhere" },
        ],
      },
    },
  ];

  it("routes Yes-path rules and everyone else to the paths' first steps", () => {
    const [wire] = fillBranchTargets(canvas, edges);
    expect(wire.data).toMatchObject({
      branches: [
        { id: "a", target: "yes1" },
        { id: "c", target: "elsewhere" },
      ],
      defaultTarget: "no1",
    });
  });

  it("reads them back as the paths, so a step added on top is not skipped", () => {
    const released = releaseBranchTargets(
      fillBranchTargets(canvas, edges),
      edges
    );
    expect(released[0].data).toMatchObject({
      branches: [
        { id: "a", target: "" },
        { id: "c", target: "elsewhere" },
      ],
      defaultTarget: undefined,
    });
  });

  it("leaves a legacy-only branch and other steps alone", () => {
    const legacy = [
      { id: "b", type: "branch", data: { branches: [{ field: "x" }] } },
      { id: "w", type: "wait", data: { seconds: 60 } },
    ];
    expect(fillBranchTargets(legacy, edges)).toEqual(legacy);
  });

  it("rewrites the list the rules came from, never adding a second copy", () => {
    const fromRules = [
      { id: "b", type: "branch", data: { rules: [{ condition: vip }] } },
    ];
    const [wire] = fillBranchTargets(fromRules, edges);
    expect(wire.data).not.toHaveProperty("branches");
    expect(wire.data).toMatchObject({ rules: [{ target: "yes1" }] });
  });
});

const serverIssue = (code: string, path: string): BuilderIssue => ({
  id: code,
  severity: "error",
  code,
  message: code,
  nodeId: "b",
  path,
  source: "server",
});

describe("branchIssuesOf", () => {
  it("places BRANCH_* issues on the path and the row they name", () => {
    const placed = branchIssuesOf([
      serverIssue(
        "BRANCH_FIELD_VALUE_INVALID",
        "data.branches[1].condition.all[0].value"
      ),
      serverIssue("BRANCH_TARGET_MISSING", "data.branches[0].target"),
      serverIssue("BRANCH_EVENT_SINCE_INVALID", "data.rules[2].condition"),
      serverIssue("INVALID_BRANCH_CONFIG", ""),
    ]);
    expect(placed.byPath[1]?.condition).toEqual([
      expect.objectContaining({ path: "all[0].value" }),
    ]);
    expect(placed.byPath[0]?.target).toHaveLength(1);
    expect(placed.byPath[2]?.condition[0].path).toBe("");
    expect(placed.node.map((i) => i.code)).toEqual(["INVALID_BRANCH_CONFIG"]);
  });

  it("does not confuse path 1 with path 10", () => {
    const placed = branchIssuesOf([
      serverIssue("BRANCH_TARGET_MISSING", "data.branches[10].target"),
    ]);
    expect(placed.byPath[1]).toBeUndefined();
    expect(placed.byPath[10]?.target).toHaveLength(1);
  });
});

describe("summary and setup", () => {
  it("names the paths on the node", () => {
    expect(
      conditionBranchSummary({
        branches: [
          { label: "VIP", condition: vip, target: "" },
          { condition: vip, target: "" },
        ],
      })
    ).toBe("VIP, Path 2, or everyone else");
    expect(conditionBranchSummary({ branches: [{ field: "x" }] })).toBe("");
  });

  it("holds a path with no rule", () => {
    expect(
      branchSetupIssue({
        branches: [{ condition: vip }, { condition: null }],
      })
    ).toEqual({
      code: "BRANCH_CONDITION_MISSING",
      message: "Path 2 has no rule yet",
    });
    expect(branchSetupIssue({ branches: [{ condition: vip }] })).toBeNull();
  });
});
