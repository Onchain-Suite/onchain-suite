import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useContractsList } from "./use-contracts-list";
import type {
  ProjectSettingsAddressRow,
  ProjectSettingsFormData,
} from "@/settings/types/project-settings";

const settings = (
  rows: ProjectSettingsAddressRow[]
): ProjectSettingsFormData => ({
  name: "Acme",
  email: "",
  phone: "",
  taxId: "",
  address: "",
  timezone: "UTC",
  tokenTicker: "",
  primaryChains: [],
  contractAddresses: rows,
  treasuryWallets: [],
  teamWallets: [],
});

const rows = (n: number): ProjectSettingsAddressRow[] =>
  Array.from({ length: n }, (_, i) => ({
    chain: "eth-mainnet",
    address: `0x${i + 1}`,
  }));

describe("useContractsList", () => {
  it("is empty before the settings load", () => {
    const { result } = renderHook(() => useContractsList(undefined));
    expect(result.current.contracts).toEqual([]);
    expect(result.current.pager.items).toEqual([]);
  });

  it("leaves out rows with no address", () => {
    const data = settings([...rows(2), { chain: "eth-mainnet", address: "" }]);
    const { result } = renderHook(() => useContractsList(data));
    expect(result.current.contracts).toHaveLength(2);
  });

  it("pages five at a time and can jump to a later page", () => {
    const data = settings(rows(6));
    const { result } = renderHook(() => useContractsList(data));
    expect(result.current.pager.items).toHaveLength(5);

    act(() => result.current.pager.setPage(1));

    expect(result.current.pager.items.map((r) => r.address)).toEqual(["0x6"]);
  });

  it("keeps the same contracts array while the rows are the same", () => {
    const data = settings(rows(2));
    const { result, rerender } = renderHook(() => useContractsList(data));
    const first = result.current.contracts;
    rerender();
    expect(result.current.contracts).toBe(first);
  });
});
