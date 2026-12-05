import { describe, expect, it } from "vitest";

import {
  draftToDeleteTarget,
  filterByName,
  splitSearchHits,
  toAutomation,
  toDraft,
  toTemplate,
} from "./automation-list-items";

describe("toAutomation", () => {
  it("rejects non-objects and rows without an id", () => {
    expect(toAutomation(null)).toBeNull();
    expect(toAutomation("x")).toBeNull();
    expect(toAutomation({ name: "no id" })).toBeNull();
    expect(toAutomation({ id: "" })).toBeNull();
  });

  it("falls back to draft for unknown, archived or malformed statuses", () => {
    for (const status of ["archived", "ACTIVE", "weird", 5, null, undefined]) {
      expect(toAutomation({ id: "a", status })?.status).toBe("draft");
    }
    expect(toAutomation({ id: "a", status: "active" })?.status).toBe("active");
    expect(toAutomation({ id: "a", status: "paused" })?.status).toBe("paused");
  });

  it("reads alternate id and trigger field names", () => {
    const a = toAutomation({
      automation_id: "z",
      triggerType: "form",
      triggerEvent: "submit",
    });
    expect(a?.id).toBe("z");
    expect(a?.trigger).toMatchObject({ type: "form", event: "submit" });
  });

  it("keeps unknown revenue null, not 0", () => {
    expect(toAutomation({ id: "a" })?.revenue).toBeNull();
    expect(toAutomation({ id: "a", revenue: "oops" })?.revenue).toBeNull();
    expect(toAutomation({ id: "a", revenue: 0 })?.revenue).toBe(0);
  });

  it("derives the conversion rate only when entries exist", () => {
    expect(
      toAutomation({ id: "a", entries: 200, conversions: 50 })?.conversionRate
    ).toBe(25);
    expect(
      toAutomation({ id: "a", entries: 0, conversions: 5 })?.conversionRate
    ).toBe(0);
  });
});

describe("toDraft", () => {
  it("only maps draft rows", () => {
    expect(toDraft({ id: "a", status: "active" })).toBeNull();
    expect(toDraft({ id: "a", status: "archived" })?.id).toBe("a");
    expect(toDraft({})).toBeNull();
  });
});

describe("toTemplate", () => {
  it("needs an id and defaults the rest", () => {
    expect(toTemplate({ name: "x" })).toBeNull();
    expect(toTemplate(undefined)).toBeNull();
    expect(toTemplate({ templateId: "t" })).toEqual({
      id: "t",
      name: "Template",
      description: "",
      category: "template",
      uses: 0,
    });
  });
});

describe("splitSearchHits", () => {
  const rows = [{ status: "draft" }, { status: "active" }, "junk", null];
  it("splits drafts from the rest and drops non-objects", () => {
    expect(splitSearchHits(rows, "drafts")).toHaveLength(1);
    expect(splitSearchHits(rows, "active")).toHaveLength(1);
    expect(splitSearchHits([], "active")).toEqual([]);
  });
});

describe("filterByName / draftToDeleteTarget", () => {
  it("returns the same list for an empty query and filters case-insensitively", () => {
    const rows = [{ name: "Welcome" }, { name: "Churn" }];
    expect(filterByName(rows, "")).toBe(rows);
    expect(filterByName(rows, "WEL")).toEqual([{ name: "Welcome" }]);
    expect(filterByName([], "x")).toEqual([]);
  });

  it("builds a draft delete target with unknown revenue", () => {
    const t = draftToDeleteTarget({
      id: "d",
      name: "n",
      description: "",
      trigger: { type: "t", event: "e" },
      lastEdited: "-",
    });
    expect(t).toMatchObject({ id: "d", status: "draft", revenue: null });
  });
});
