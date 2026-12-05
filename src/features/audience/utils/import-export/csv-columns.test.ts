import { describe, expect, it } from "vitest";

import {
  autoMapHeader,
  buildColumnMapping,
  parseCsvColumns,
} from "./csv-columns";

describe("autoMapHeader", () => {
  it.each([
    ["Email Address", "email"],
    ["Full Name", "name"],
    ["Wallet", "wallet"],
    ["Public Address", "wallet"],
    ["Tags", "tags"],
    ["x", "x"],
    ["Twitter", "x"],
    ["Warpcast", "farcaster"],
    ["Favorite color", ""],
  ])("maps %s to %s", (header, expected) => {
    expect(autoMapHeader(header)).toBe(expected);
  });
});

describe("parseCsvColumns", () => {
  it("collects headers, samples and auto-mapping", () => {
    const cols = parseCsvColumns(
      '"email",wallet\na@x.io,0x1\nb@x.io,\nc@x.io,0x3'
    );
    expect(cols).toEqual([
      {
        header: "email",
        sample: ["a@x.io", "b@x.io", "c@x.io"],
        mappedTo: "email",
      },
      { header: "wallet", sample: ["0x1", "0x3"], mappedTo: "wallet" },
    ]);
  });
});

describe("buildColumnMapping", () => {
  it("skips unmapped columns and namespaces custom ones", () => {
    expect(
      buildColumnMapping([
        { header: "Email", sample: [], mappedTo: "email" },
        { header: "Skip me", sample: [], mappedTo: "" },
        { header: "Favorite Color", sample: [], mappedTo: "custom" },
      ])
    ).toEqual({
      Email: "email",
      "Favorite Color": "attributes.Favorite_Color",
    });
  });
});
