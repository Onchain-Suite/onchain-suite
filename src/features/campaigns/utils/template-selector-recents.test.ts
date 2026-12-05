import { describe, expect, it } from "vitest";

import { parseRecents } from "./template-selector-recents";

describe("parseRecents", () => {
  it("returns empty for null, junk and non-objects", () => {
    expect(parseRecents(null)).toEqual({});
    expect(parseRecents("not json")).toEqual({});
    expect(parseRecents("null")).toEqual({});
    expect(parseRecents('"x"')).toEqual({});
  });

  it("keeps only finite numeric values with non-blank keys", () => {
    const raw = JSON.stringify({ a: 1, b: "2", " ": 3, c: null, d: 4.5 });
    expect(parseRecents(raw)).toEqual({ a: 1, d: 4.5 });
  });
});
