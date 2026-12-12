import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { usePricedUsage } from "./use-priced-usage";

const org = vi.hoisted(() => ({ id: "org1" as string | null }));
vi.mock("@/lib/utils", async () => ({
  ...(await vi.importActual<object>("@/lib/utils")),
  getSelectedOrganizationId: () => org.id,
}));
const service = vi.hoisted(() => ({ getPricedUsage: vi.fn() }));
vi.mock("@/billing/billing.service", () => ({ billingService: service }));

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => usePricedUsage(), { wrapper });
}

beforeEach(() => {
  org.id = "org1";
  service.getPricedUsage.mockReset();
});

describe("usePricedUsage", () => {
  it("returns a whole response", async () => {
    const body = {
      plan: { key: "g", label: "Growth" },
      lines: [],
      period: "p",
    };
    service.getPricedUsage.mockResolvedValue(body);
    const { result } = setup();
    await waitFor(() => expect(result.current.data).toEqual(body));
    expect(result.current.isLoading).toBe(false);
  });

  it("returns nothing for a partial payload", async () => {
    service.getPricedUsage.mockResolvedValue({ plan: { key: "g" } });
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toBeUndefined();
  });

  it("returns nothing for a failed read", async () => {
    service.getPricedUsage.mockRejectedValue(new Error("down"));
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toBeUndefined();
  });
});
