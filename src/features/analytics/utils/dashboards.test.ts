import { describe, expect, it } from "vitest";

import { BUILT_IN_IDS, isBuiltIn, makeId } from "./dashboards";

describe("dashboard ids", () => {
  it("knows the four built-in pages and nothing else", () => {
    expect(BUILT_IN_IDS).toEqual([
      "overview",
      "engagement",
      "conversions",
      "retention",
    ]);
    expect(isBuiltIn("retention")).toBe(true);
    expect(isBuiltIn("growth")).toBe(false);
    expect(isBuiltIn("cabc123")).toBe(false);
  });

  it("makes distinct, prefixed ids", () => {
    const a = makeId("c");
    expect(a.startsWith("c")).toBe(true);
    expect(makeId("c")).not.toBe(a);
  });
});
