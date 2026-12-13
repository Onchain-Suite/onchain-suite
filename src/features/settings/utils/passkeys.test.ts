import { describe, expect, it } from "vitest";

import {
  getPasskeysView,
  passkeyErrorMessage,
  resolvePasskeyRename,
} from "./passkeys";

describe("passkeyErrorMessage", () => {
  it("uses the error message when present", () => {
    expect(passkeyErrorMessage(new Error("Denied"), "fallback")).toBe("Denied");
  });

  it("falls back for blank messages and non-errors", () => {
    expect(passkeyErrorMessage(new Error("   "), "fallback")).toBe("fallback");
    expect(passkeyErrorMessage("boom", "fallback")).toBe("fallback");
    expect(passkeyErrorMessage(null, "fallback")).toBe("fallback");
    expect(passkeyErrorMessage(undefined, "fallback")).toBe("fallback");
  });
});

describe("getPasskeysView", () => {
  it("prioritises loading, then error, then empty", () => {
    expect(getPasskeysView({ isPending: true, isError: true, count: 0 })).toBe(
      "loading"
    );
    expect(getPasskeysView({ isPending: false, isError: true, count: 3 })).toBe(
      "error"
    );
    expect(
      getPasskeysView({ isPending: false, isError: false, count: 0 })
    ).toBe("empty");
    expect(
      getPasskeysView({ isPending: false, isError: false, count: 1 })
    ).toBe("list");
  });
});

describe("resolvePasskeyRename", () => {
  it("rejects an empty or whitespace-only draft", () => {
    expect(resolvePasskeyRename("", "Mac")).toEqual({ kind: "empty" });
    expect(resolvePasskeyRename("   ", null)).toEqual({ kind: "empty" });
  });

  it("is unchanged when the trimmed draft matches the current name", () => {
    expect(resolvePasskeyRename("  Mac ", "Mac")).toEqual({
      kind: "unchanged",
    });
  });

  it("treats a null current name as the empty string", () => {
    expect(resolvePasskeyRename("Work", null)).toEqual({
      kind: "rename",
      name: "Work",
    });
  });

  it("returns the trimmed name when it changed", () => {
    expect(resolvePasskeyRename("  Personal Mac  ", "Mac")).toEqual({
      kind: "rename",
      name: "Personal Mac",
    });
  });
});
