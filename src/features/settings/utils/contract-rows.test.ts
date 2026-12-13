import { describe, expect, it } from "vitest";

import {
  EMPTY_CONTRACT_DRAFT,
  lastPageIndex,
  listedContracts,
  lookupableContracts,
  submittedInterfaces,
  validateContractDraft,
  withFeeRate,
  withoutContract,
} from "./contract-rows";
import type { ProjectSettingsAddressRow } from "@/settings/types/project-settings";

const row = (
  address: string,
  over: Partial<ProjectSettingsAddressRow> = {}
): ProjectSettingsAddressRow => ({ chain: "eth-mainnet", address, ...over });

describe("listedContracts and lookupableContracts", () => {
  it("handle a missing list", () => {
    expect(listedContracts(undefined)).toEqual([]);
    expect(lookupableContracts(undefined)).toEqual([]);
  });

  it("list rows with an address, lookups need a chain too", () => {
    const rows = [row("0xa"), row(""), { address: "0xnochain" }, row("0xb")];
    expect(listedContracts(rows).map((r) => r.address)).toEqual([
      "0xa",
      "0xnochain",
      "0xb",
    ]);
    expect(lookupableContracts(rows).map((r) => r.address)).toEqual([
      "0xa",
      "0xb",
    ]);
  });
});

describe("lastPageIndex", () => {
  it.each([
    [0, 5, 0],
    [1, 5, 0],
    [5, 5, 0],
    [6, 5, 1],
    [10, 5, 1],
    [11, 5, 2],
  ])("%i rows at %i a page is page %i", (count, perPage, page) => {
    expect(lastPageIndex(count, perPage)).toBe(page);
  });
});

describe("validateContractDraft", () => {
  const valid = {
    ...EMPTY_CONTRACT_DRAFT,
    chain: "base-mainnet",
    address: "0xnew",
  };

  it("asks for a chain first", () => {
    expect(validateContractDraft({ ...valid, chain: "", address: "" })).toEqual(
      {
        ok: false,
        error: "Select a chain",
        field: "chain",
      }
    );
  });

  it("then an address, treating blanks as missing", () => {
    expect(validateContractDraft({ ...valid, address: "   " })).toEqual({
      ok: false,
      error: "Enter a contract address",
      field: "address",
    });
  });

  it("then a fee rate", () => {
    expect(validateContractDraft({ ...valid, feeRate: "abc" })).toEqual({
      ok: false,
      error: "Enter a number between 0 and 100",
      field: "feeRate",
    });
    expect(validateContractDraft({ ...valid, feeRate: "0.123" })).toMatchObject(
      {
        ok: false,
        field: "feeRate",
      }
    );
  });

  it("leaves out a blank label and a blank fee rate", () => {
    const result = validateContractDraft({
      ...valid,
      address: " 0xnew ",
      label: " ",
    });
    expect(result).toEqual({
      ok: true,
      row: { chain: "base-mainnet", address: "0xnew", label: undefined },
    });
    if (result.ok) expect("feeBps" in result.row).toBe(false);
  });

  it("keeps a typed 0 fee rate as 0 bps and converts percent to bps", () => {
    expect(validateContractDraft({ ...valid, feeRate: "0" })).toMatchObject({
      ok: true,
      row: { feeBps: 0 },
    });
    expect(
      validateContractDraft({ ...valid, feeRate: "0.3", label: " Pool " })
    ).toMatchObject({ ok: true, row: { feeBps: 30, label: "Pool" } });
  });
});

describe("withoutContract", () => {
  it("drops only the row with this chain and address", () => {
    const rows = [
      row("0xa"),
      row("0xa", { chain: "base-mainnet" }),
      row("0xb"),
    ];
    expect(
      withoutContract(rows, { chain: "eth-mainnet", address: "0xa" })
    ).toEqual([row("0xa", { chain: "base-mainnet" }), row("0xb")]);
  });

  it("leaves the list alone for an unknown contract", () => {
    expect(
      withoutContract([row("0xa")], { chain: "eth-mainnet", address: "0xz" })
    ).toEqual([row("0xa")]);
    expect(
      withoutContract([row("0xa")], { chain: "base-mainnet", address: "0xa" })
    ).toEqual([row("0xa")]);
  });
});

describe("withFeeRate", () => {
  const rows = [
    row("0xa", { feeBps: 30 }),
    row("0xa", { chain: "base-mainnet" }),
  ];

  it("sets the fee on the row matching address and chain only", () => {
    const next = withFeeRate(rows, {
      chain: "base-mainnet",
      address: "0xa",
      feeBps: 100,
    });
    expect(next[0]).toBe(rows[0]);
    expect(next[1].feeBps).toBe(100);
  });

  it("keeps a real 0", () => {
    const next = withFeeRate(rows, {
      chain: "eth-mainnet",
      address: "0xa",
      feeBps: 0,
    });
    expect(next[0].feeBps).toBe(0);
  });

  it("removes the key, not zeroes it, when the fee is cleared", () => {
    const next = withFeeRate(rows, {
      chain: "eth-mainnet",
      address: "0xa",
      feeBps: undefined,
    });
    expect("feeBps" in next[0]).toBe(false);
    expect(rows[0].feeBps).toBe(30);
  });
});

describe("submittedInterfaces", () => {
  const rows = [row("0xa"), row("0xb"), row("0xc"), row("0xd")];

  it("maps only the lookups that found a submitted interface", () => {
    const map = submittedInterfaces(rows, [
      { data: { submitted: true, eventCount: 3 } },
      { data: { submitted: false, eventCount: 0 } },
      {},
      { data: { submitted: true, eventCount: 0 } },
    ]);
    expect([...map]).toEqual([
      ["0xa", 3],
      ["0xd", 0],
    ]);
  });

  it("tolerates fewer results than rows", () => {
    expect(submittedInterfaces(rows, []).size).toBe(0);
  });
});
