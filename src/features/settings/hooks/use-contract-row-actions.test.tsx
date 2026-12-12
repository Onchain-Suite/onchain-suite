import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useContractRowActions } from "./use-contract-row-actions";
import {
  projectSettingsQueries,
  projectSettingsService,
} from "@/settings/project-settings.service";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const save = vi.spyOn(projectSettingsService, "saveProjectSettings");

const settings: ProjectSettingsFormData = {
  name: "Acme",
  email: "",
  phone: "",
  taxId: "",
  address: "",
  timezone: "UTC",
  tokenTicker: "",
  primaryChains: [],
  contractAddresses: [
    { chain: "eth-mainnet", address: "0xa", feeBps: 30 },
    { chain: "base-mainnet", address: "0xa" },
    { chain: "eth-mainnet", address: "0xb" },
  ],
  treasuryWallets: [],
  teamWallets: [],
};

/** `null` means the settings never loaded. */
function setup(current: ProjectSettingsFormData | null = settings) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  const setData = vi.spyOn(client, "setQueryData");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return {
    ...renderHook(() => useContractRowActions("org_1", current ?? undefined), {
      wrapper,
    }),
    setData,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  save.mockImplementation(async (values) => values);
});

describe("useContractRowActions", () => {
  it("removes the row with that chain and address, and caches the saved settings", async () => {
    const { result, setData } = setup();

    act(() => result.current.remove({ chain: "eth-mainnet", address: "0xa" }));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Contract removed")
    );
    const remaining = [
      { chain: "base-mainnet", address: "0xa" },
      { chain: "eth-mainnet", address: "0xb" },
    ];
    expect(save).toHaveBeenCalledWith(
      { ...settings, contractAddresses: remaining },
      "org_1"
    );
    expect(setData).toHaveBeenCalledWith(
      projectSettingsQueries.detail("org_1").queryKey,
      expect.objectContaining({ contractAddresses: remaining })
    );
  });

  it("disables removing while it is in flight", async () => {
    save.mockReturnValue(new Promise(() => undefined));
    const { result } = setup();

    act(() => result.current.remove({ chain: "eth-mainnet", address: "0xa" }));

    await waitFor(() => expect(result.current.removing).toBe(true));
  });

  it("keeps everything and toasts when removal fails", async () => {
    save.mockRejectedValue(new Error("Forbidden"));
    const { result, setData } = setup();

    act(() => result.current.remove({ chain: "eth-mainnet", address: "0xa" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Forbidden"));
    expect(setData).not.toHaveBeenCalled();
  });

  it("uses a generic message when removal fails without an Error", async () => {
    save.mockRejectedValue(undefined);
    const { result } = setup();

    act(() => result.current.remove({ chain: "eth-mainnet", address: "0xa" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to remove contract")
    );
  });

  it("sets a fee on the matching address and chain only, keeping a typed 0", async () => {
    const { result } = setup();

    await act(() =>
      result.current.saveFee({
        chain: "base-mainnet",
        address: "0xa",
        feeBps: 0,
      })
    );

    expect(save.mock.calls[0][0].contractAddresses).toEqual([
      { chain: "eth-mainnet", address: "0xa", feeBps: 30 },
      { chain: "base-mainnet", address: "0xa", feeBps: 0 },
      { chain: "eth-mainnet", address: "0xb" },
    ]);
    expect(toast.success).toHaveBeenCalledWith(
      "Fee rate saved. It applies at each wallet's next enrichment."
    );
  });

  it("clears a fee by leaving the key off", async () => {
    const { result } = setup();

    await act(() =>
      result.current.saveFee({
        chain: "eth-mainnet",
        address: "0xa",
        feeBps: undefined,
      })
    );

    expect("feeBps" in save.mock.calls[0][0].contractAddresses[0]).toBe(false);
  });

  it("rejects the fee save and toasts when it fails", async () => {
    save.mockRejectedValue(new Error("Rejected"));
    const { result } = setup();

    await act(async () => {
      await expect(
        result.current.saveFee({
          chain: "eth-mainnet",
          address: "0xa",
          feeBps: 1,
        })
      ).rejects.toThrow("Rejected");
    });

    expect(toast.error).toHaveBeenCalledWith("Rejected");
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("uses a generic fee message for a non-Error failure", async () => {
    save.mockRejectedValue(undefined);
    const { result } = setup();

    await act(async () => {
      await result.current
        .saveFee({ chain: "eth-mainnet", address: "0xa", feeBps: 1 })
        .catch(() => undefined);
    });

    expect(toast.error).toHaveBeenCalledWith("Failed to save fee rate");
  });

  it("cannot remove or save a fee when the settings never loaded", async () => {
    const { result } = setup(null);

    act(() => result.current.remove({ chain: "eth-mainnet", address: "0xa" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Project settings not loaded yet"
      )
    );
    expect(save).not.toHaveBeenCalled();
  });
});
