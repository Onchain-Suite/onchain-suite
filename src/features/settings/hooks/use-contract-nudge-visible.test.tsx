import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useContractNudgeVisible } from "./use-contract-nudge-visible";

const { get, org } = vi.hoisted(() => ({
  get: vi.fn(),
  org: { id: "org_1" as string | null },
}));

vi.mock("@/lib/api-client", () => ({
  apiClient: { get, put: vi.fn(), request: vi.fn() },
}));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({ organizationId: org.id }),
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

const settings = (contracts: unknown[]) => ({
  data: { success: true, data: { contractAddresses: contracts } },
});

beforeEach(() => {
  get.mockReset();
  org.id = "org_1";
});

describe("useContractNudgeVisible", () => {
  it("follows a host-provided flag without fetching", () => {
    expect(
      renderHook(() => useContractNudgeVisible(false), { wrapper }).result
        .current
    ).toBe(true);
    expect(
      renderHook(() => useContractNudgeVisible(true), { wrapper }).result
        .current
    ).toBe(false);
    expect(get).not.toHaveBeenCalled();
  });

  it("stays hidden while loading, then shows when there are no contracts", async () => {
    get.mockResolvedValue(settings([]));
    const { result } = renderHook(() => useContractNudgeVisible(), { wrapper });
    expect(result.current).toBe(false);
    await waitFor(() => expect(result.current).toBe(true));
  });

  it("stays hidden once a contract is saved", async () => {
    get.mockResolvedValue(settings([{ address: "0x1" }]));
    const { result } = renderHook(() => useContractNudgeVisible(), { wrapper });
    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(result.current).toBe(false);
  });

  it("does not fetch without an organization", () => {
    org.id = null;
    renderHook(() => useContractNudgeVisible(), { wrapper });
    expect(get).not.toHaveBeenCalled();
  });

  it("nudges when the read fails (no contracts known)", async () => {
    get.mockRejectedValue(new Error("down"));
    const { result } = renderHook(() => useContractNudgeVisible(), { wrapper });
    await waitFor(() => expect(result.current).toBe(true));
  });
});
