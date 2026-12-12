import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSupportedChains } from "./use-supported-chains";
import { projectSettingsService } from "@/settings/project-settings.service";

const org = vi.hoisted(() => ({ id: "org_1" as string | null }));
vi.mock("@/hooks/client/use-account-org", () => ({
  useAccountOrg: () => ({
    organizationId: org.id,
    orgHeaders: undefined,
    session: null,
  }),
}));

const getChains = vi.spyOn(projectSettingsService, "getSupportedChains");

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useSupportedChains(), { wrapper });
}

beforeEach(() => {
  vi.clearAllMocks();
  org.id = "org_1";
  getChains.mockResolvedValue([
    { slug: "eth-mainnet", label: "Ethereum", family: "evm", testnet: false },
  ]);
});

describe("useSupportedChains", () => {
  it("labels known slugs and reads unknown ones as themselves", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.chains).toHaveLength(1));

    expect(result.current.chainLabel("eth-mainnet")).toBe("Ethereum");
    expect(result.current.chainLabel("zk")).toBe("zk");
    expect(result.current.chainLabel()).toBe("");
  });

  it("has no chains, and slugs read as themselves, when the read fails", async () => {
    getChains.mockRejectedValue(new Error("down"));
    const { result } = setup();

    await waitFor(() => expect(getChains).toHaveBeenCalled());
    expect(result.current.chains).toEqual([]);
    expect(result.current.chainLabel("eth-mainnet")).toBe("eth-mainnet");
  });

  it("never fetches without an organization", () => {
    org.id = null;
    const { result } = setup();

    expect(result.current.chains).toEqual([]);
    expect(getChains).not.toHaveBeenCalled();
  });
});
