import { describe, expect, it } from "vitest";

import { keepUnsavedEdits } from "./keep-unsaved-edits";

interface Draft {
  a: string;
  b: string;
  list: string[];
}

const before: Draft = { a: "1", b: "2", list: ["x"] };

describe("keepUnsavedEdits", () => {
  it("follows the new source for every untouched field", () => {
    const next: Draft = { a: "9", b: "8", list: ["y"] };
    expect(keepUnsavedEdits(before, before, next)).toEqual(next);
  });

  it("keeps an edited field and updates the rest", () => {
    const next: Draft = { a: "9", b: "8", list: ["y"] };
    const edited: Draft = { ...before, a: "typed" };
    expect(keepUnsavedEdits(edited, before, next)).toEqual({
      a: "typed",
      b: "8",
      list: ["y"],
    });
  });

  it("keeps an edited list and compares lists by content", () => {
    const next: Draft = { ...before, a: "9" };
    expect(
      keepUnsavedEdits({ ...before, list: ["x", "z"] }, before, next).list
    ).toEqual(["x", "z"]);
    expect(
      keepUnsavedEdits({ ...before, list: ["x"] }, before, {
        ...before,
        list: ["q"],
      }).list
    ).toEqual(["q"]);
  });
});
