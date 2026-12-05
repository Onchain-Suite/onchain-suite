import { describe, expect, it } from "vitest";

import { summarizeReach } from "./audience-step-reach";

describe("summarizeReach", () => {
  it("is complete when the page is not full", () => {
    const out = summarizeReach({ items: [] });
    expect(out).toMatchObject({ email: 0, push: 0, complete: true });
  });

  it("is incomplete for a full page with a larger total", () => {
    const items = Array.from({ length: 200 }, (_, i) => ({ id: String(i) }));
    expect(summarizeReach({ items, meta: { totalItems: 500 } }).complete).toBe(
      false
    );
    expect(summarizeReach({ items, meta: { totalItems: 200 } }).complete).toBe(
      true
    );
  });
});
