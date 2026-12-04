import { describe, expect, it } from "vitest";

import { FIELDS } from "./segment-builder";

describe("segment builder fields", () => {
  it("labels each field with the unit the backend compares in", () => {
    const label = (v: string) => FIELDS.find((f) => f.value === v)?.label;
    expect(label("wallet_balance")).toBe("Portfolio value (USD)");
    expect(label("transaction_count")).toBe("Transactions (last 90 days)");
    expect(label("token_held")).toBe("Tokens held (count)");
  });
});
