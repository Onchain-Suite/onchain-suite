import { describe, expect, it } from "vitest";

import { resolveStructuredColumns } from "./structured-columns";

describe("resolveStructuredColumns", () => {
  it("prefers an exact column name over a substring match", () => {
    const columns = resolveStructuredColumns([
      { wallet_label: "a", wallet: "0x1", balance: 5, share: 0.1 },
    ]);
    expect(columns.holder).toBe("wallet");
    expect(columns.amount).toBe("balance");
    expect(columns.share).toBe("share");
  });

  it("returns null for roles the rows do not carry", () => {
    const columns = resolveStructuredColumns([{ holder: "a" }]);
    expect(columns.holder).toBe("holder");
    expect(columns.chain).toBeNull();
    expect(columns.hash).toBeNull();
  });
});
