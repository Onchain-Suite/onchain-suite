import { describe, expect, it } from "vitest";

import {
  normalizeEvent,
  shorten,
  toActivityRows,
} from "./campaign-detail-activity";

describe("shorten", () => {
  it("abbreviates wallet addresses only", () => {
    const addr = "0x1234567890abcdef1234567890abcdef12345678";
    expect(shorten(addr)).toBe("0x1234…5678");
    expect(shorten("vitalik.eth")).toBe("vitalik.eth");
  });
});

describe("normalizeEvent", () => {
  it("rejects non-objects", () => {
    expect(normalizeEvent(null, 0)).toBeNull();
    expect(normalizeEvent("x", 0)).toBeNull();
  });

  it("prefers contact ens, strips the email. prefix, detects in-app", () => {
    const row = normalizeEvent(
      { type: "Email.Opened", contact: { ens: "a.eth", email: "x@y.z" } },
      3
    );
    expect(row).toEqual({
      id: "opened-3",
      who: "a.eth",
      type: "opened",
      channel: "Email",
      when: undefined,
    });
    expect(normalizeEvent({ type: "inapp.viewed" }, 0)?.channel).toBe("In-app");
    expect(normalizeEvent({}, 1)?.who).toBeNull();
  });
});

describe("toActivityRows", () => {
  it("returns newest first, capped at 12, and tolerates non-arrays", () => {
    expect(toActivityRows(undefined)).toEqual([]);
    const events = Array.from({ length: 15 }, (_, i) => ({ id: `e${i}` }));
    const rows = toActivityRows(events);
    expect(rows).toHaveLength(12);
    expect(rows[0].id).toBe("e14");
  });
});
