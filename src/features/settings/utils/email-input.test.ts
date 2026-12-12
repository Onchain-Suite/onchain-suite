import { describe, expect, it } from "vitest";

import { parseEmailInput } from "./email-input";

describe("parseEmailInput", () => {
  it("trims and lower-cases", () => {
    expect(parseEmailInput("  New.Person@Acme.XYZ ")).toBe(
      "new.person@acme.xyz"
    );
  });

  it.each([
    "",
    "   ",
    "a@b",
    "not-an-email",
    "a b@c.co",
    "@c.co",
    "a@.co",
    "a@@c.co",
  ])("rejects %j", (raw) => {
    expect(parseEmailInput(raw)).toBeNull();
  });

  it("accepts a plus-tagged address on a subdomain", () => {
    expect(parseEmailInput("a+tag@mail.acme.co")).toBe("a+tag@mail.acme.co");
  });
});
