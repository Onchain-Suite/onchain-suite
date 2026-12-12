import { describe, expect, it } from "vitest";

import {
  addTag,
  nameToCreate,
  removeTag,
  unchosenOptions,
} from "./tag-selection";

describe("addTag", () => {
  it("appends a new tag", () => {
    expect(addTag(["a"], "b")).toEqual(["a", "b"]);
  });
  it("returns the same list for blank or duplicate input", () => {
    const tags = ["a"];
    expect(addTag(tags, "")).toBe(tags);
    expect(addTag(tags, "a")).toBe(tags);
  });
});

describe("removeTag", () => {
  it("removes only the tag, tolerating one that is absent", () => {
    expect(removeTag(["a", "b"], "a")).toEqual(["b"]);
    expect(removeTag(["a"], "z")).toEqual(["a"]);
    expect(removeTag([], "a")).toEqual([]);
  });
});

describe("unchosenOptions", () => {
  it("drops options already chosen", () => {
    const options = [
      { value: "a", label: "A" },
      { value: "b", label: "B" },
    ];
    expect(unchosenOptions(options, ["a"])).toEqual([options[1]]);
    expect(unchosenOptions(options, [])).toEqual(options);
    expect(unchosenOptions([], ["a"])).toEqual([]);
  });
});

describe("nameToCreate", () => {
  it("trims, and refuses blank names or a create already pending", () => {
    expect(nameToCreate("  new  ", false)).toBe("new");
    expect(nameToCreate("   ", false)).toBeNull();
    expect(nameToCreate("", false)).toBeNull();
    expect(nameToCreate("new", true)).toBeNull();
  });
});
