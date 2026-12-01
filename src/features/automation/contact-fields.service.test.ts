import { describe, expect, it } from "vitest";

import { parseContactFields } from "./contact-fields.service";

describe("parseContactFields", () => {
  it("reads the documented shape, inside or outside the envelope", () => {
    const fields = [
      {
        key: "tier",
        label: "Tier",
        type: "enum",
        options: ["gold", { value: "silver", label: "Silver" }],
      },
      { key: "points", type: "NUMBER" },
    ];
    const expected = [
      {
        key: "tier",
        label: "Tier",
        type: "enum",
        options: [
          { value: "gold", label: "gold" },
          { value: "silver", label: "Silver" },
        ],
      },
      { key: "points", label: "points", type: "number", options: [] },
    ];
    expect(parseContactFields({ fields })).toEqual(expected);
    expect(parseContactFields({ success: true, data: { fields } })).toEqual(
      expected
    );
  });

  it("treats an unknown type as text and skips entries with no key", () => {
    expect(
      parseContactFields({
        fields: [{ key: "x", type: "json" }, { label: "no key" }, "junk"],
      })
    ).toEqual([{ key: "x", label: "x", type: "text", options: [] }]);
  });
});
