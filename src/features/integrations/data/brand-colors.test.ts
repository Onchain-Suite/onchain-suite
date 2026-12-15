import { describe, expect, it } from "vitest";

import { BRAND_COLORS, brandColorFor } from "./brand-colors";

describe("brand colours", () => {
  it("are all six-digit hex values", () => {
    for (const [id, hex] of Object.entries(BRAND_COLORS)) {
      expect(hex, id).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it("answer null for a vendor with no colour", () => {
    expect(brandColorFor("mailchimp")).toBe("#FFE01B");
    expect(brandColorFor("not-a-vendor")).toBeNull();
  });
});
