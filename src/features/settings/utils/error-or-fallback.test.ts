import { describe, expect, it } from "vitest";

import { errorOrFallback } from "./error-or-fallback";

describe("errorOrFallback", () => {
  it("uses an Error's message", () => {
    expect(errorOrFallback(new Error("Forbidden"), "Failed")).toBe("Forbidden");
  });

  it("keeps an empty Error message rather than swapping in the fallback", () => {
    expect(errorOrFallback(new Error(""), "Failed")).toBe("");
  });

  it.each([["nope"], [undefined], [null], [{ message: "x" }], [0]])(
    "falls back for the non-Error %j",
    (value) => {
      expect(errorOrFallback(value, "Failed")).toBe("Failed");
    }
  );
});
