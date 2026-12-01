import { describe, expect, it } from "vitest";

import {
  describeCondition,
  describeRules,
  isRuleBasedRefusal,
  isRulesComplete,
  isRuleSegment,
  pointsNotInDiscordExample,
  readSegmentRulesError,
  ruleIssuesOf,
  segmentRulesErrorMessage,
  segmentRulesOf,
} from "./segment-rules";
import type { ContactFieldDefinition } from "@/features/automation/contracts/contact-fields";

const field = (
  key: string,
  type: ContactFieldDefinition["type"],
  label = key
): ContactFieldDefinition =>
  ({
    id: key,
    key,
    label,
    type,
    options: [],
    defaultValue: null,
    description: null,
    showInTable: true,
    position: 0,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  }) as ContactFieldDefinition;

const axiosError = (status: number, data: unknown) => ({
  response: { status, data },
});

describe("segmentRulesOf", () => {
  it("reads criteria.rules off a rule list", () => {
    const rules = { kind: "field", key: "points", op: "gt", value: 500 };
    expect(segmentRulesOf({ criteria: { rules } })).toEqual(rules);
    expect(isRuleSegment({ criteria: { rules: { all: [rules] } } })).toBe(true);
  });

  it("is null for a tag-backed list, null rules, or junk", () => {
    expect(segmentRulesOf({ criteria: { tagIds: ["t1"] } })).toBeNull();
    expect(segmentRulesOf({ criteria: { rules: null } })).toBeNull();
    expect(segmentRulesOf({ criteria: { rules: "x" } })).toBeNull();
    expect(segmentRulesOf({})).toBeNull();
    expect(isRuleSegment({ criteria: null })).toBe(false);
  });
});

describe("readSegmentRulesError / ruleIssuesOf", () => {
  const invalid = {
    code: "SEGMENT_RULES_INVALID",
    message: "Segment rules are invalid",
    errors: [
      {
        code: "FIELD_VALUE_INVALID",
        path: "all[0].value",
        message: '"gt" needs a number',
      },
      {
        code: "EVENT_SINCE_INVALID",
        path: "all[1].since",
        message: "Pick a number of days",
      },
    ],
  };

  it("maps SEGMENT_RULES_INVALID errors onto row issues, paths untouched", () => {
    const info = readSegmentRulesError(axiosError(400, invalid));
    expect(info.status).toBe(400);
    expect(ruleIssuesOf(info)).toEqual([
      {
        severity: "error",
        code: "FIELD_VALUE_INVALID",
        message: '"gt" needs a number',
        path: "all[0].value",
      },
      {
        severity: "error",
        code: "EVENT_SINCE_INVALID",
        message: "Pick a number of days",
        path: "all[1].since",
      },
    ]);
  });

  it("reads the app envelope ({ error: {...} }) too", () => {
    const info = readSegmentRulesError(
      axiosError(400, { success: false, error: invalid })
    );
    expect(info.code).toBe("SEGMENT_RULES_INVALID");
    expect(info.errors).toHaveLength(2);
  });

  it("reads an Error whose cause is the axios error", () => {
    const e = new Error("x", {
      cause: axiosError(400, { code: "SEGMENT_IS_RULE_BASED" }),
    });
    expect(isRuleBasedRefusal(e)).toBe(true);
  });

  it("gives no row issues for other codes, and a sentence for each", () => {
    const refused = readSegmentRulesError(
      axiosError(400, { code: "SEGMENT_IS_RULE_BASED" })
    );
    expect(ruleIssuesOf(refused)).toEqual([]);
    expect(segmentRulesErrorMessage(refused)).toMatch(
      /can't be added or removed by hand/
    );
    expect(
      segmentRulesErrorMessage(readSegmentRulesError(axiosError(403, {})))
    ).toMatch(/owners, admins and editors/);
    expect(
      segmentRulesErrorMessage(
        readSegmentRulesError(axiosError(500, { message: "boom" }))
      )
    ).toBe("boom");
  });

  it("drops malformed error entries and defaults a missing message", () => {
    const info = readSegmentRulesError(
      axiosError(400, {
        code: "SEGMENT_RULES_INVALID",
        errors: [null, { code: "X" }],
      })
    );
    expect(info.errors).toEqual([
      { code: "X", path: "", message: "This rule is not valid." },
    ]);
  });
});

describe("isRulesComplete", () => {
  it("needs a field, an event, and a value where the operator takes one", () => {
    expect(
      isRulesComplete({ kind: "field", key: "", op: "eq", value: "x" })
    ).toBe(false);
    expect(isRulesComplete({ kind: "field", key: "points", op: "gt" })).toBe(
      false
    );
    expect(
      isRulesComplete({ kind: "field", key: "tags", op: "in", value: [] })
    ).toBe(false);
    expect(
      isRulesComplete({ kind: "field", key: "in_discord", op: "is_false" })
    ).toBe(true);
    expect(
      isRulesComplete({
        kind: "event",
        event: "",
        op: "happened",
        since: { days: 7 },
      })
    ).toBe(false);
    expect(
      isRulesComplete({
        all: [
          { kind: "field", key: "points", op: "gt", value: 500 },
          {
            any: [
              {
                kind: "event",
                event: "stamp_earned",
                op: "happened",
                since: { days: 30 },
              },
            ],
          },
        ],
      })
    ).toBe(true);
  });

  it("treats an empty group as incomplete", () => {
    expect(isRulesComplete({ all: [] })).toBe(false);
  });

  it("leaves a wrong-typed value to the backend", () => {
    expect(
      isRulesComplete({ kind: "field", key: "points", op: "gt", value: "lots" })
    ).toBe(true);
  });
});

describe("describeCondition / describeRules", () => {
  const fields = [
    field("points", "number", "Points"),
    field("in_discord", "boolean", "In Discord"),
  ];

  it("says a field rule with the field's label and the operator's words", () => {
    expect(
      describeCondition(
        { kind: "field", key: "points", op: "gt", value: 500 },
        fields
      )
    ).toBe("Points is more than 500");
    expect(
      describeCondition(
        { kind: "field", key: "in_discord", op: "is_false" },
        fields
      )
    ).toBe("In Discord is false");
    expect(
      describeCondition(
        { kind: "field", key: "tier", op: "in", value: ["gold", "silver"] },
        fields
      )
    ).toBe("tier is one of gold, silver");
  });

  it("says an event rule with its window and filters", () => {
    expect(
      describeCondition(
        {
          kind: "event",
          event: "stamp_earned",
          op: "happened",
          since: { days: 1 },
          where: [{ path: "stamp.tier", op: "eq", value: "gold" }],
        },
        fields
      )
    ).toBe("did stamp_earned in the last 1 day, where stamp.tier eq gold");
    expect(
      describeCondition(
        {
          kind: "event",
          event: "login",
          op: "not_happened",
          since: { days: 30 },
        },
        fields
      )
    ).toBe("did not do login in the last 30 days");
  });

  it("lays a tree out as headed, indented lines with unique paths", () => {
    const lines = describeRules(
      {
        all: [
          { kind: "field", key: "points", op: "gt", value: 500 },
          { any: [{ kind: "field", key: "in_discord", op: "is_false" }] },
        ],
      },
      fields
    );
    expect(lines.map((l) => [l.path, l.depth, l.heading, l.text])).toEqual([
      ["", 0, true, "All of these:"],
      ["all[0]", 1, false, "Points is more than 500"],
      ["all[1]", 1, true, "Any of these:"],
      ["all[1].any[0]", 2, false, "In Discord is false"],
    ]);
  });
});

describe("pointsNotInDiscordExample", () => {
  it("uses the workspace's own points and discord fields", () => {
    expect(
      pointsNotInDiscordExample([
        field("points", "number"),
        field("in_discord", "boolean"),
      ])
    ).toEqual({
      all: [
        { kind: "field", key: "points", op: "gt", value: 500 },
        { kind: "field", key: "in_discord", op: "is_false" },
      ],
    });
  });

  it("falls back to the Discord member sync key", () => {
    expect(
      pointsNotInDiscordExample([field("loyalty_points", "number")])
    ).toEqual({
      all: [
        { kind: "field", key: "loyalty_points", op: "gt", value: 500 },
        { kind: "field", key: "discordUserId", op: "not_exists" },
      ],
    });
  });

  it("offers nothing without a number field about points", () => {
    expect(pointsNotInDiscordExample([field("points", "text")])).toBeNull();
    expect(pointsNotInDiscordExample([])).toBeNull();
  });
});
