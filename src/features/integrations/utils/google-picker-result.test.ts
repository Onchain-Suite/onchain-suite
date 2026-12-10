import { describe, expect, it } from "vitest";

import { readPickerResponse } from "./google-picker-result";

describe("readPickerResponse", () => {
  it("reads the first sheet picked", () => {
    expect(
      readPickerResponse({
        action: "picked",
        docs: [
          { id: "1AbC", name: "Holders", mimeType: "x" },
          { id: "2", name: "Other" },
        ],
      })
    ).toEqual({ kind: "picked", id: "1AbC", name: "Holders" });
  });

  it("keeps a nameless pick, with no name", () => {
    expect(
      readPickerResponse({ action: "picked", docs: [{ id: "1AbC" }] })
    ).toEqual({ kind: "picked", id: "1AbC", name: null });
  });

  it("reads a closed picker, or a pick with no id, as a cancel", () => {
    expect(readPickerResponse({ action: "cancel" })).toEqual({
      kind: "cancel",
    });
    expect(readPickerResponse({ action: "picked", docs: [] })).toEqual({
      kind: "cancel",
    });
    expect(
      readPickerResponse({ action: "picked", docs: [{ id: " " }] })
    ).toEqual({ kind: "cancel" });
  });

  it("ignores the in-between callbacks", () => {
    expect(readPickerResponse({ action: "loaded" })).toBeNull();
    expect(readPickerResponse({})).toBeNull();
  });

  it("reads with the loaded library's own constants", () => {
    const keys = {
      Response: { ACTION: "a", DOCUMENTS: "d" },
      Action: { PICKED: "p", CANCEL: "c" },
      Document: { ID: "i", NAME: "n" },
    };
    expect(
      readPickerResponse({ a: "p", d: [{ i: "x", n: "y" }] }, keys)
    ).toEqual({ kind: "picked", id: "x", name: "y" });
  });
});
