import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { usePaygWallet } from "./use-payg-wallet";

const org = vi.hoisted(() => ({ id: "org1" as string | null }));
vi.mock("@/lib/utils", async () => ({
  ...(await vi.importActual<object>("@/lib/utils")),
  getSelectedOrganizationId: () => org.id,
}));
const service = vi.hoisted(() => ({ getPaygWallet: vi.fn() }));
vi.mock("@/billing/billing.service", () => ({ billingService: service }));

function setup() {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => usePaygWallet(), { wrapper });
}

beforeEach(() => {
  org.id = "org1";
  service.getPaygWallet.mockReset();
});

describe("usePaygWallet", () => {
  it("is loading, with no view, until the wallet arrives", async () => {
    service.getPaygWallet.mockResolvedValue({ balanceUsd: 12 });
    const { result } = setup();
    expect(result.current.isLoading).toBe(true);
    expect(result.current.view).toBeNull();
    await waitFor(() => expect(result.current.view?.balanceUsd).toBe(12));
  });

  it("keeps a real 0 balance as 0 and an unknown one as null", async () => {
    service.getPaygWallet.mockResolvedValueOnce({ balanceUsd: 0 });
    const zero = setup();
    await waitFor(() => expect(zero.result.current.view?.balanceUsd).toBe(0));

    service.getPaygWallet.mockResolvedValueOnce({ balanceUsd: null });
    const unknown = setup();
    await waitFor(() => expect(unknown.result.current.view).not.toBeNull());
    expect(unknown.result.current.view?.balanceUsd).toBeNull();
  });

  it("reports a failed read, with no view", async () => {
    service.getPaygWallet.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.view).toBeNull();
  });

  it("does not ask without an organization", () => {
    org.id = null;
    const { result } = setup();
    expect(service.getPaygWallet).not.toHaveBeenCalled();
    expect(result.current.view).toBeNull();
  });
});
