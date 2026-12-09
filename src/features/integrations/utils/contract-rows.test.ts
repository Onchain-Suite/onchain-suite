import { describe, expect, it } from "vitest";

import { mergeContractRows } from "./contract-rows";
import type { ContractIndexView } from "@/audience/contracts";

const A = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const B = "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599";

const index = (over: Partial<ContractIndexView>): ContractIndexView =>
  ({
    id: "i1",
    chain: "base-mainnet",
    address: A,
    label: null,
    contractName: "FiatToken",
    phase: "live",
    eventsIndexed: 3,
    events: [],
    ...over,
  }) as ContractIndexView;

describe("mergeContractRows", () => {
  it("joins an index to its tracked contract, case-insensitively", () => {
    const rows = mergeContractRows(
      [{ address: A.toLowerCase(), chain: "base-mainnet" }],
      [index({})]
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ label: "FiatToken", index: { id: "i1" } });
  });

  it("matches a chain alias when the address has one index", () => {
    const rows = mergeContractRows(
      [{ address: A, chain: "base" }],
      [index({})]
    );
    expect(rows[0].index?.id).toBe("i1");
  });

  it("keeps contracts with no index, and indexes with no contract", () => {
    const rows = mergeContractRows(
      [{ address: B, chain: "eth-mainnet", label: "WBTC" }],
      [index({})]
    );
    expect(rows.map((r) => [r.label, r.index?.id ?? null])).toEqual([
      ["WBTC", null],
      ["FiatToken", "i1"],
    ]);
  });
});
