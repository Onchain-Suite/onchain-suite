import { describe, expect, it } from "vitest";

import { resolveSunset } from "./sunset-setting";

describe("resolveSunset", () => {
  it("prefers the server, including a real false", () => {
    expect(resolveSunset(false, true)).toBe(false);
    expect(resolveSunset(true, false)).toBe(true);
  });

  it("falls back to the graph's setting", () => {
    expect(resolveSunset(undefined, false)).toBe(false);
  });

  it.each([undefined, null, "false", 0, {}])(
    "defaults to skipping them for %j",
    (settings) => {
      expect(resolveSunset(undefined, settings)).toBe(true);
    }
  );
});
