import { describe, expect, it } from "vitest";

import { checkEventName } from "./event-name";

describe("checkEventName", () => {
  it("accepts and lower-cases a backend-valid name", () => {
    expect(checkEventName("  Stamp_Earned ")).toEqual({
      ok: true,
      name: "stamp_earned",
    });
    expect(checkEventName("app:points.crossed-1k").ok).toBe(true);
  });

  it("allows an empty name, which means none is chosen yet", () => {
    expect(checkEventName("   ")).toEqual({ ok: true, name: "" });
  });

  it("rejects what POST /events would reject", () => {
    expect(checkEventName("stamp earned").ok).toBe(false);
    expect(checkEventName("stamp!").ok).toBe(false);
    expect(checkEventName("a".repeat(65)).ok).toBe(false);
    expect(checkEventName("a".repeat(64)).ok).toBe(true);
  });
});
