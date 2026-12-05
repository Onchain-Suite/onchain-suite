import { describe, expect, it } from "vitest";

import {
  buildImportQuery,
  detectImportFormat,
  parseImportTags,
} from "./import-format";

describe("detectImportFormat", () => {
  it("detects csv and json case-insensitively", () => {
    expect(detectImportFormat("a.CSV")).toBe("csv");
    expect(detectImportFormat("a.json")).toBe("json");
    expect(detectImportFormat("a.xlsx")).toBeUndefined();
  });
});

describe("buildImportQuery", () => {
  it("omits tags when there are none", () => {
    const q = buildImportQuery({ listId: "l1", chain: "eth", tags: [] });
    expect(q).toMatchObject({
      listId: "l1",
      defaultChain: "eth",
      dedupeKey: "auto",
    });
    expect("tags" in q).toBe(false);
  });

  it("joins tags", () => {
    expect(
      buildImportQuery({ listId: "l", chain: "", tags: ["a", "b"] }).tags
    ).toBe("a,b");
  });
});

describe("parseImportTags", () => {
  it("trims, drops empties and caps at 25", () => {
    expect(parseImportTags(" a, ,b ")).toEqual(["a", "b"]);
    expect(parseImportTags(Array(40).fill("t").join(","))).toHaveLength(25);
  });
});
