import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useContractInterfaces } from "./use-contract-interfaces";
import type { ProjectSettingsAddressRow } from "@/settings/types/project-settings";

const abi = vi.hoisted(() => ({ lookup: vi.fn() }));
vi.mock("@/automation", () => ({
  automationBuilderQueries: {
    contractInterface: (
      chain: string,
      address: string,
      organizationId: string | undefined
    ) => ({
      queryKey: ["contract-interface", chain, address] as const,
      queryFn: () => abi.lookup(chain, address, organizationId),
    }),
  },
}));

const row = (address: string): ProjectSettingsAddressRow => ({
  chain: "eth-mainnet",
  address,
});

function setup(rows: ProjectSettingsAddressRow[] | undefined) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useContractInterfaces("org_1", rows), { wrapper });
}

beforeEach(() => vi.clearAllMocks());

describe("useContractInterfaces", () => {
  it("maps each address with a submitted ABI to its event count, keeping a real 0", async () => {
    abi.lookup.mockImplementation(async (_chain: string, address: string) =>
      address === "0xa"
        ? { submitted: true, eventCount: 3 }
        : address === "0xb"
          ? { submitted: true, eventCount: 0 }
          : { submitted: false }
    );
    const rows = [row("0xa"), row("0xb"), row("0xc")];
    const { result } = setup(rows);

    await waitFor(() => expect(result.current.size).toBe(2));
    expect(result.current.get("0xa")).toBe(3);
    expect(result.current.get("0xb")).toBe(0);
    expect(result.current.has("0xc")).toBe(false);
    expect(abi.lookup).toHaveBeenCalledWith("eth-mainnet", "0xa", "org_1");
  });

  it("reads a failed lookup as not submitted", async () => {
    abi.lookup.mockRejectedValue(new Error("down"));
    const rows = [row("0xa")];
    const { result } = setup(rows);

    await waitFor(() => expect(abi.lookup).toHaveBeenCalled());
    expect(result.current.size).toBe(0);
  });

  it("skips contracts with no chain", () => {
    const rows: ProjectSettingsAddressRow[] = [{ address: "0xnochain" }];
    const { result } = setup(rows);

    expect(abi.lookup).not.toHaveBeenCalled();
    expect(result.current.size).toBe(0);
  });

  it("does nothing before the settings load", () => {
    const { result } = setup(undefined);
    expect(abi.lookup).not.toHaveBeenCalled();
    expect(result.current.size).toBe(0);
  });
});
