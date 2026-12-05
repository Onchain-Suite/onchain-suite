import { describe, expect, it } from "vitest";

import { base58DecodedLength } from "./base58";

describe("base58DecodedLength", () => {
  it("decodes a Solana public key to 32 bytes", () => {
    expect(
      base58DecodedLength("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU")
    ).toBe(32);
    // System program: 32 zero bytes.
    expect(base58DecodedLength("11111111111111111111111111111111")).toBe(32);
  });

  it("counts leading 1s as zero bytes", () => {
    expect(base58DecodedLength("1")).toBe(1);
    expect(base58DecodedLength("2")).toBe(1);
    expect(base58DecodedLength("z")).toBe(1);
    expect(base58DecodedLength("12")).toBe(2);
  });

  it("rejects characters outside the alphabet", () => {
    expect(base58DecodedLength("0OIl")).toBeNull();
  });
});
