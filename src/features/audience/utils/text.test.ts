import { describe, expect, it } from "vitest";

import { hashHue, prettifyKey, toTitleCase } from "@/audience/utils/text";

describe("hashHue", () => {
  it("hashes a string to a stable hue", () => {
    const a = hashHue("abc");
    const b = hashHue("abc");
    expect(a).toBe(b);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(360);
  });
});

describe("prettifyKey", () => {
  it("humanizes snake and camel keys and upper-cases acronyms", () => {
    expect(prettifyKey("wallet_age_days")).toBe("Wallet Age Days");
    expect(prettifyKey("firstSeenAt")).toBe("First Seen At");
    expect(prettifyKey("ens_url")).toBe("ENS URL");
  });
});

describe("toTitleCase", () => {
  it("title-cases separated words", () => {
    expect(toTitleCase("lucas.martin")).toBe("Lucas Martin");
  });
});
