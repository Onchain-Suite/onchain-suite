import { describe, expect, it } from "vitest";

import {
  buildSnippetPreview,
  csvToTable,
  objectsToTable,
  splitCsvLine,
} from "./preview-table";

describe("splitCsvLine", () => {
  it("handles quoted commas and escaped quotes", () => {
    expect(splitCsvLine('a,"b,c","d""e"')).toEqual(["a", "b,c", 'd"e']);
  });
});

describe("csvToTable", () => {
  it("returns null for empty text", () => {
    expect(csvToTable("   ")).toBeNull();
  });

  it("pads short rows and caps the row count", () => {
    const table = csvToTable("a,b\n1\n2,3\n4,5", 2);
    expect(table).toEqual({
      headers: ["a", "b"],
      rows: [
        ["1", ""],
        ["2", "3"],
      ],
    });
  });
});

describe("objectsToTable", () => {
  it("unions keys and stringifies cells", () => {
    expect(objectsToTable([{ a: 1 }, { b: null, a: { x: 1 } }])).toEqual({
      headers: ["a", "b"],
      rows: [
        ["1", ""],
        ['{"x":1}', ""],
      ],
    });
  });

  it("returns null when nothing is an object", () => {
    expect(objectsToTable([1, "x", null])).toBeNull();
  });
});

describe("buildSnippetPreview", () => {
  it("builds a table from a JSON array of objects", () => {
    expect(buildSnippetPreview('[{"email":"a@x.io"}]', true).table).toEqual({
      headers: ["email"],
      rows: [["a@x.io"]],
    });
  });

  it("reads the data array of a JSON object", () => {
    expect(
      buildSnippetPreview('{"data":[{"n":1}]}', true).table?.headers
    ).toEqual(["n"]);
  });

  it("falls back to JSON text when records are not objects", () => {
    expect(buildSnippetPreview("[1,2,3,4]", true)).toEqual({
      table: null,
      text: JSON.stringify([1, 2, 3], null, 2),
    });
  });

  it("falls back to the first 12 lines otherwise", () => {
    const text = Array.from({ length: 20 }, (_, i) => `l${i}`).join("\n");
    const out = buildSnippetPreview(text, false);
    expect(out.table).toBeNull();
    expect(out.text.split("\n")).toHaveLength(12);
  });
});
